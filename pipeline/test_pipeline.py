"""tests for the parts of the jobs that don't need any accounts"""

import pytest

from bot import require_paper_key
from brokerage import account_rows
from datetime import date

from strategy import PORTFOLIO_SIZE, is_rebalance_night, last_trading_day, pick_rows, plan_rebalance


# fridays rebalance, the other weekdays don't, and a thursday before a friday holiday does
def test_rebalance_only_on_the_weeks_last_trading_day():
    week = [date(2026, 12, d) for d in (7, 8, 9, 10, 11, 14)]
    assert is_rebalance_night(date(2026, 12, 11), week)
    assert not is_rebalance_night(date(2026, 12, 10), week)
    good_friday_week = [date(2027, 3, 22), date(2027, 3, 25), date(2027, 3, 29)]
    assert is_rebalance_night(date(2027, 3, 25), good_friday_week)
    # a weekend or holiday night never trades
    assert not is_rebalance_night(date(2026, 12, 12), week)


# on a saturday the latest trading day is friday, so a missed friday night can catch up
def test_last_trading_day_for_catch_up():
    days = [date(2026, 12, 3), date(2026, 12, 4), date(2026, 12, 7), date(2026, 12, 8)]
    assert last_trading_day(date(2026, 12, 5), days) == date(2026, 12, 4)
    assert is_rebalance_night(last_trading_day(date(2026, 12, 6), days), days)
    # monday's latest trading day is monday itself, which never rebalances
    assert not is_rebalance_night(last_trading_day(date(2026, 12, 7), days), days)


# dropped stocks get sold, new picks get an equal slice, kept ones close to their slice aren't touched
def test_plan_rebalance():
    orders = plan_rebalance(["AAA", "BBB", "CCC"], {"BBB": 5_200.0, "ZZZ": 4_000.0}, equity=100_000)
    assert [(o.symbol, o.side) for o in orders] == [("ZZZ", "sell"), ("AAA", "buy"), ("CCC", "buy")]
    assert orders[1].notional == round(100_000 / PORTFOLIO_SIZE, 2)
    assert orders[0].close_all


# a kept stock that ran way up gets trimmed back to its slice, one that fell far gets topped up
def test_plan_rebalance_trims_and_tops_up():
    orders = plan_rebalance(["AAA", "BBB", "CCC"], {"AAA": 9_000.0, "BBB": 3_000.0, "CCC": 5_500.0}, equity=100_000)
    assert [(o.symbol, o.side, o.notional) for o in orders] == [("AAA", "sell", 4_000.0), ("BBB", "buy", 2_000.0)]
    assert not orders[0].close_all


# the week's rows say which picks were kept, new, sold or skipped for earnings
def test_pick_rows():
    ranked = {"AAA": {"rank": 1, "sector": "Energy", "reasons": ["x"]}, "BBB": {"rank": 2}, "ZZZ": {"rank": 90}, "EEE": {"rank": 3}}
    rows = pick_rows("2026-12-11", ["AAA", "BBB"], {"BBB", "ZZZ"}, ranked, {"EEE"})
    assert {r["symbol"]: r["status"] for r in rows} == {"AAA": "new", "BBB": "kept", "ZZZ": "sold", "EEE": "skipped_earnings"}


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


# the bot only ever starts with a paper key, a live (AK) key or anything else stops it before any order
def test_bot_refuses_anything_but_a_paper_key():
    assert require_paper_key("PKTEST123") == "PKTEST123"
    for key in ("AKLIVE123", "pk-lowercase", "", " PKSPACE"):
        with pytest.raises(RuntimeError):
            require_paper_key(key)
