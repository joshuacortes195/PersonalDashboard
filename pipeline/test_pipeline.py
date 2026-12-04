"""tests for the parts of the jobs that don't need any accounts"""

from brokerage import account_rows
from strategy import MAX_POSITIONS, decide, plan_orders, summarize


# a confident model with calm news buys, the same model with bad news doesn't
def test_decide_buy_and_veto():
    assert decide(0.66, 0.1) == "buy"
    assert decide(0.66, -0.3) == "hold"
    assert decide(0.55, None) == "hold"


# a model leaning hard down, or ugly news, means sell
def test_decide_sell():
    assert decide(0.35, 0.0) == "sell"
    assert decide(0.7, -0.6) == "sell"


# the summary says why there was no trade
def test_summary_mentions_the_bar():
    text = summarize("NVDA", 0.58, 0.3, "hold")
    assert "0.58" in text and "Below the 0.60 bar" in text


# sells come first, buys take 10% each, and the bot never goes past its cash
def test_plan_orders():
    orders = plan_orders({"AAA": "buy", "BBB": "buy", "CCC": "sell", "DDD": "hold"}, {"CCC", "DDD"}, cash=1500, equity=10_000)
    assert [(o.symbol, o.side) for o in orders] == [("CCC", "sell"), ("AAA", "buy")]
    assert orders[1].notional == 1000


# a full book means no new buys
def test_plan_orders_respects_max_positions():
    held = {f"S{i}" for i in range(MAX_POSITIONS)}
    assert plan_orders({"NEW": "buy"}, held, cash=50_000, equity=100_000) == []


# snaptrade's nested answer becomes holdings and a balance
def test_account_rows():
    rows, balance = account_rows({
        "account": {"id": "acct1", "institution_name": "Robinhood", "balance": {"total": {"amount": 1234.5}}},
        "balances": [{"cash": 34.5}],
        "positions": [
            {"symbol": {"symbol": {"symbol": "nvda"}}, "units": 2, "price": 182.4, "average_purchase_price": 120},
            {"symbol": {"symbol": {}}, "units": 1, "price": 1},
        ],
    })
    assert rows == [{
        "id": "acct1|nvda", "account": "acct1", "institution": "Robinhood", "symbol": "NVDA", "quantity": 2,
        "price": 182.4, "market_value": 364.8, "cost_basis": 240, "updated_at": rows[0]["updated_at"],
    }]
    assert balance["total_value"] == 1234.5 and balance["cash"] == 34.5
