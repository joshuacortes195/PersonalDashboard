"""copies my robinhood and vanguard positions from snaptrade (read only) into supabase"""

from datetime import datetime, timezone


# reads a number snaptrade sends as text, None when it's missing or blank
def num(value):
    if value in (None, ""):
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


# turns one account's positions and balance answers into holdings rows and a balance row
def account_rows(account: dict, positions: list[dict], balances: dict, institution: str | None) -> tuple[list[dict], dict]:
    account_id = account.get("id", "unknown")
    now = datetime.now(timezone.utc).isoformat()

    rows = []
    for p in positions:
        symbol = ((p.get("instrument") or {}).get("symbol") or "").upper()
        units = num(p.get("units"))
        if not symbol or not units:
            continue
        price = num(p.get("price"))
        # snaptrade's cost basis is per share, so the total is that times the shares
        per_share = num(p.get("cost_basis"))
        rows.append({
            "id": f"{account_id}|{symbol}",
            "account": account_id,
            "institution": institution,
            "symbol": symbol,
            "quantity": units,
            "price": price,
            "market_value": round(units * price, 2) if price is not None else None,
            "cost_basis": round(units * per_share, 2) if per_share is not None else None,
            "updated_at": now,
        })

    # cash comes as a list per currency, the total from the balance or the account summary
    cash = sum(num(c.get("amount")) or 0 for c in balances.get("cash") or [])
    total = num((balances.get("net_value") or {}).get("amount"))
    if total is None:
        total = num((account.get("net_value") or {}).get("amount"))
    balance = {
        "account": account_id,
        "institution": institution,
        "total_value": round(total, 2) if total is not None else round(cash + sum((r["market_value"] or 0) for r in rows), 2),
        "cash": round(cash, 2),
        "updated_at": now,
    }
    return rows, balance


def main() -> str:
    # imports here so the tests above don't need the sdk installed
    from snaptrade_client import SnapTrade, SnapTradeAuth

    from common import delete, env, upsert

    client = SnapTrade(auth=SnapTradeAuth.personal_api_key(client_id=env("SNAPTRADE_CLIENT_ID"), consumer_key=env("SNAPTRADE_CONSUMER_KEY")))
    info = client.account_information
    accounts = info.list_all_user_accounts().body["results"]
    # brokerage names by id, like "Robinhood" and "Vanguard US"
    names = {b["id"]: b.get("display_name") or b.get("name") for b in client.reference_data.list_all_brokerages().body}

    total_positions = 0
    for account in accounts:
        positions = info.get_all_account_positions(account_id=account["id"]).body["results"]
        balances = info.get_account_balances_v2(account_id=account["id"]).body
        rows, balance = account_rows(dict(account), [dict(p) for p in positions], dict(balances), names.get(account.get("institution_id")))
        # clears positions i've sold since the last run, then saves what's there now
        delete("holdings", {"account": f"eq.{account['id']}"})
        upsert("holdings", rows)
        upsert("account_balances", [balance])
        total_positions += len(rows)
    return f"{len(accounts)} accounts, {total_positions} positions"


if __name__ == "__main__":
    from common import run

    run("brokerage", main)
