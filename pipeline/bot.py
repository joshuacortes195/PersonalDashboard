"""nightly paper bot: logs the account every weeknight, and on the last trading night of the week
rebalances into the ranker's top 20 in an alpaca paper account

orders go in after the close as day orders, so they fill at the next open. it never touches real money:
the alpaca client is created with paper=True and there's no setting to change that, and it refuses
to start at all unless the key id is a paper key (PK...).
"""

import os
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

from strategy import KEEP_RANK, PORTFOLIO_SIZE, SECTOR_CAP, is_rebalance_night, last_trading_day, pick_rows, plan_rebalance

PREDICTOR = Path(os.environ.get("PREDICTOR_DIR", "stock-predictor"))


# alpaca paper keys start with PK and live ones with AK, so anything but a paper key stops the bot before it trades
def require_paper_key(key_id: str) -> str:
    if not key_id.startswith("PK"):
        raise RuntimeError("ALPACA_KEY_ID isn't a paper key (those start with PK), refusing to run")
    return key_id


# the market's own date, the action runs after midnight utc so the runner's date is a day ahead
def market_today() -> date:
    return datetime.now(ZoneInfo("America/New_York")).date()


# stocks that report earnings during the coming week, checked only for the ones the bot might buy
def reporting_next_week(symbols: list[str], today: date) -> set[str]:
    import yfinance as yf

    start, end = today + timedelta(days=1), today + timedelta(days=9)
    out = set()
    for s in symbols:
        try:
            dates = yf.Ticker(s).calendar.get("Earnings Date") or []
        except Exception:  # noqa: BLE001, no calendar just means no known report
            continue
        if any(start <= d <= end for d in dates if isinstance(d, date)):
            out.add(s)
    return out


# rebalances into this week's picks, returns a short note on what happened
def rebalance(client, today: date, positions: dict[str, float], equity: float) -> str:
    sys.path.insert(0, str(PREDICTOR / "src"))
    import pandas as pd
    from alpaca.trading.enums import OrderSide, TimeInForce
    from alpaca.trading.requests import MarketOrderRequest
    from stock_predictor.ranking import select_portfolio

    from common import select, upsert

    rows = select("rankings", {"select": "symbol,rank,sector,reasons", "as_of": f"eq.{today}", "in_universe": "is.true", "order": "rank"})
    # stale rankings mean the nightly job failed, so the bot sits the week out instead of trading on old data
    if not rows:
        return f"no rankings for {today}, skipped the rebalance"

    ranked = pd.DataFrame(rows).rename(columns={"symbol": "Ticker"})
    ranked["score"] = -ranked["rank"]
    by_symbol = {r["symbol"]: r for r in rows}

    # earnings checks only for the stocks near the top that the bot doesn't already hold
    candidates = [r["symbol"] for r in rows[:PORTFOLIO_SIZE * 3] if r["symbol"] not in positions]
    skip = reporting_next_week(candidates, today)
    held = set(positions)
    picks = select_portfolio(ranked, held=held, n=PORTFOLIO_SIZE, sector_cap=SECTOR_CAP, keep_rank=KEEP_RANK, exclude=skip)

    orders = plan_rebalance(picks, positions, equity)
    failed = []
    for order in orders:
        # one rejected order (like a stock that can't trade in fractions) shouldn't stop the rest
        try:
            if order.close_all:
                client.close_position(order.symbol)
            else:
                side = OrderSide.BUY if order.side == "buy" else OrderSide.SELL
                client.submit_order(MarketOrderRequest(symbol=order.symbol, notional=order.notional, side=side, time_in_force=TimeInForce.DAY))
        except Exception as e:  # noqa: BLE001
            failed.append(f"{order.symbol} ({e})")

    # only the skipped stocks that would have made the cut are worth showing
    near_top = {s for s in skip if by_symbol[s]["rank"] <= PORTFOLIO_SIZE + len(skip)}
    upsert("bot_picks", pick_rows(str(today), picks, held, by_symbol, near_top))
    sells = sum(o.close_all for o in orders)
    resized = sum(o.symbol in held and not o.close_all for o in orders)
    note = f"rebalanced: {len(orders) - sells - resized} buys, {sells} sells, {resized} resized, {len(skip)} skipped for earnings"
    return note + (f", failed: {', '.join(failed)}" if failed else "")


def main() -> str:
    from alpaca.trading.client import TradingClient
    from alpaca.trading.requests import GetCalendarRequest, GetOrdersRequest

    from common import env, select, upsert

    # checks the key is a paper one before the client even exists
    client = TradingClient(require_paper_key(env("ALPACA_KEY_ID")), env("ALPACA_SECRET_KEY"), paper=True)
    account = client.get_account()
    # what each holding is worth right now, so drifted ones can be resized
    positions = {p.symbol: float(p.market_value) for p in client.get_all_positions()}
    today = market_today()
    equity = float(account.equity)

    # trades only after the week's last trading day, every other night just records the account.
    # if that night got missed (a failed run, or the first run on a weekend) it catches up before monday's open
    calendar = client.get_calendar(GetCalendarRequest(start=today - timedelta(days=10), end=today + timedelta(days=10)))
    trading_days = [c.date if isinstance(c.date, date) else date.fromisoformat(str(c.date)[:10]) for c in calendar]
    week_end = last_trading_day(today, trading_days)
    done = week_end and select("bot_picks", {"select": "week", "week": f"eq.{week_end}", "limit": "1"})
    if week_end and is_rebalance_night(week_end, trading_days) and not done:
        note = rebalance(client, week_end, positions, equity)
    else:
        note = "already rebalanced this week" if done else "not a rebalance night"

    # copies the latest orders so fills show up on the dashboard
    recent = client.get_orders(GetOrdersRequest(status="all", limit=100))
    upsert("bot_orders", [{
        "id": str(o.id),
        "symbol": o.symbol,
        "side": o.side.value,
        "qty": float(o.filled_qty or o.qty or 0) or float(o.notional or 0),
        "status": o.status.value,
        "filled_price": float(o.filled_avg_price) if o.filled_avg_price else None,
        "submitted_at": (o.submitted_at or datetime.now(timezone.utc)).isoformat(),
        "filled_at": o.filled_at.isoformat() if o.filled_at else None,
    } for o in recent])

    # the account value next to spy's close, so the dashboard can compare with buy and hold
    spy = select("quotes", {"select": "price", "symbol": "eq.SPY"})
    if spy:
        upsert("bot_equity", [{"day": str(today), "equity": equity, "spy_close": spy[0]["price"]}])
    return f"{note}, equity {equity:,.2f}"


if __name__ == "__main__":
    from common import run

    run("bot", main)
