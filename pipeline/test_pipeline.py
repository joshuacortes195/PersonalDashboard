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


# snaptrade's positions and balance answers become holdings and a balance
def test_account_rows():
    rows, balance = account_rows(
        {"id": "acct1", "net_value": {"amount": 999.0}},
        [
            {"instrument": {"symbol": "nvda"}, "units": "2", "price": "182.4", "cost_basis": "120"},
            {"instrument": {}, "units": "1", "price": "1"},
            {"instrument": {"symbol": "amd"}, "units": "0", "price": "100"},
        ],
        {"net_value": {"amount": "1234.5"}, "cash": [{"currency": "USD", "amount": "34.5"}]},
        "Robinhood",
    )
    assert rows == [{
        "id": "acct1|NVDA", "account": "acct1", "institution": "Robinhood", "symbol": "NVDA", "quantity": 2.0,
        "price": 182.4, "market_value": 364.8, "cost_basis": 240.0, "updated_at": rows[0]["updated_at"],
    }]
    assert balance["total_value"] == 1234.5 and balance["cash"] == 34.5


# with no balance total it falls back to the account summary, then to cash plus positions
def test_account_rows_fallbacks():
    _, from_account = account_rows({"id": "a", "net_value": {"amount": 50}}, [], {"cash": []}, None)
    assert from_account["total_value"] == 50
    rows, summed = account_rows({"id": "b"}, [{"instrument": {"symbol": "VTI"}, "units": "1.5", "price": "200", "cost_basis": None}], {"cash": [{"amount": "10"}]}, "Vanguard US")
    assert rows[0]["cost_basis"] is None and summed["total_value"] == 310 and summed["cash"] == 10
