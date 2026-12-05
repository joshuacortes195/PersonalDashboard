"""the paper bot's weekly rules: when to rebalance, and the orders that turn its holdings into this week's picks

which stocks to hold comes from stock-predictor's select_portfolio (top 20, 40% sector cap, keep a held
stock while it's still in the top 40), the same rules its backtest uses. this file turns that list into orders.
"""

from dataclasses import dataclass
from datetime import date

# how many stocks the bot holds, each one gets an equal slice of the account
PORTFOLIO_SIZE = 20
# most stocks from one sector, 8 of 20 is 40%
SECTOR_CAP = 8
# a held stock stays as long as it's still ranked this high, so it doesn't churn on small rank changes
KEEP_RANK = 40
# a kept stock gets resized back to an equal slice once it drifts this far from it, smaller drifts are left alone
TRIM_BAND = 0.25


@dataclass
class Order:
    symbol: str
    side: str
    notional: float | None = None
    close_all: bool = False


# the bot only trades on the last trading day of each week, after the close, so orders fill monday morning
def is_rebalance_night(today: date, upcoming_trading_days: list[date]) -> bool:
    if today not in upcoming_trading_days:
        return False
    later = [d for d in upcoming_trading_days if d > today]
    return not later or later[0].isocalendar()[:2] != today.isocalendar()[:2]


# the most recent trading day on or before today, the one tonight's rankings come from
def last_trading_day(today: date, trading_days: list[date]) -> date | None:
    past = [d for d in trading_days if d <= today]
    return max(past) if past else None


# sells everything that dropped out of the picks, buys each new pick with an equal slice of the account,
# and trims or tops up kept picks that drifted far from their slice so one winner can't take over the account
def plan_rebalance(picks: list[str], held: dict[str, float], equity: float, band: float = TRIM_BAND) -> list[Order]:
    orders = [Order(s, "sell", close_all=True) for s in sorted(set(held) - set(picks))]
    size = round(equity / PORTFOLIO_SIZE, 2)
    if size < 1:
        return orders
    # sells go first so the trims free up cash before the buys
    for s in picks:
        diff = round(size - held[s], 2) if s in held else 0.0
        if s in held and diff < 0 and -diff > band * size:
            orders.append(Order(s, "sell", notional=-diff))
    for s in picks:
        if s not in held:
            orders.append(Order(s, "buy", notional=size))
        else:
            diff = round(size - held[s], 2)
            if diff > band * size:
                orders.append(Order(s, "buy", notional=diff))
    return orders


# the week's picks as rows for the dashboard, including what got sold or skipped for earnings
def pick_rows(week: str, picks: list[str], held: set[str], ranked: dict[str, dict], skipped: set[str]) -> list[dict]:
    rows = []
    for s in picks:
        r = ranked.get(s, {})
        rows.append({"week": week, "symbol": s, "rank": r.get("rank", 0), "sector": r.get("sector"),
                     "status": "kept" if s in held else "new", "reasons": r.get("reasons", [])})
    for s in sorted(held - set(picks)):
        r = ranked.get(s, {})
        rows.append({"week": week, "symbol": s, "rank": r.get("rank", 0), "sector": r.get("sector"),
                     "status": "sold", "reasons": []})
    for s in sorted(skipped):
        r = ranked.get(s, {})
        rows.append({"week": week, "symbol": s, "rank": r.get("rank", 0), "sector": r.get("sector"),
                     "status": "skipped_earnings", "reasons": r.get("reasons", [])})
    return rows
