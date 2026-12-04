"""nightly paper bot: reads tonight's signals and trades fake money in an alpaca paper account

orders go in after the close as day orders, so they fill at the next open. it never touches real money:
the alpaca client is created with paper=True and there's no setting to change that.
"""

from datetime import date, datetime, timezone

from strategy import plan_orders


def main() -> str:
    from alpaca.trading.client import TradingClient
    from alpaca.trading.enums import OrderSide, TimeInForce
    from alpaca.trading.requests import GetOrdersRequest, MarketOrderRequest

    from common import env, select, upsert

    client = TradingClient(env("ALPACA_KEY_ID"), env("ALPACA_SECRET_KEY"), paper=True)
    account = client.get_account()
    positions = {p.symbol for p in client.get_all_positions()}

    today = date.today().isoformat()
    signals = select("signals", {"select": "symbol,action", "as_of": f"eq.{today}"})
    actions = {s["symbol"]: s["action"] for s in signals}

    orders = plan_orders(actions, positions, float(account.cash), float(account.equity))
    for order in orders:
        if order.close_all:
            client.close_position(order.symbol)
        else:
            client.submit_order(MarketOrderRequest(symbol=order.symbol, notional=order.notional, side=OrderSide.BUY, time_in_force=TimeInForce.DAY))

    # copies the last month of orders so fills show up on the dashboard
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
        upsert("bot_equity", [{"day": today, "equity": float(account.equity), "spy_close": spy[0]["price"]}])
    return f"{len(orders)} orders, equity {float(account.equity):,.2f}"


if __name__ == "__main__":
    from common import run

    run("bot", main)
