"""copies my robinhood and vanguard positions from snaptrade (read only) into supabase"""

from datetime import datetime, timezone


# walks nested dicts and returns None as soon as a key is missing
def dig(obj, *keys):
    for key in keys:
        if not isinstance(obj, dict):
            return None
        obj = obj.get(key)
    return obj


# turns one account's holdings answer into holdings rows and a balance row
def account_rows(holdings: dict) -> tuple[list[dict], dict]:
    account = holdings.get("account") or {}
    account_id = account.get("id", "unknown")
    institution = account.get("institution_name")
    now = datetime.now(timezone.utc).isoformat()

    rows = []
    for p in holdings.get("positions") or []:
        symbol = dig(p, "symbol", "symbol", "symbol")
        units = p.get("units")
        if not symbol or not units:
            continue
        price = p.get("price")
        avg = p.get("average_purchase_price")
        rows.append({
            "id": f"{account_id}|{symbol}",
            "account": account_id,
            "institution": institution,
            "symbol": symbol.upper(),
            "quantity": units,
            "price": price,
            "market_value": round(units * price, 2) if price is not None else None,
            "cost_basis": round(units * avg, 2) if avg is not None else None,
            "updated_at": now,
        })

    cash = sum((b.get("cash") or 0) for b in holdings.get("balances") or [])
    total = dig(account, "balance", "total", "amount")
    balance = {
        "account": account_id,
        "institution": institution,
        "total_value": total if total is not None else round(cash + sum((r["market_value"] or 0) for r in rows), 2),
        "cash": round(cash, 2),
        "updated_at": now,
    }
    return rows, balance


def main() -> str:
    # imports here so the tests above don't need the sdk installed
    from snaptrade_client import SnapTrade, SnapTradeAuth

    from common import delete, env, upsert

    client = SnapTrade(auth=SnapTradeAuth.personal_api_key(client_id=env("SNAPTRADE_CLIENT_ID"), consumer_key=env("SNAPTRADE_CONSUMER_KEY")))
    accounts = client.account_information.list_all_user_accounts().body
    total_positions = 0
    for account in accounts:
        holdings = client.account_information.get_user_holdings(account_id=account["id"]).body
        rows, balance = account_rows(dict(holdings))
        # clears positions i've sold since the last run, then saves what's there now
        delete("holdings", {"account": f"eq.{account['id']}"})
        upsert("holdings", rows)
        upsert("account_balances", [balance])
        total_positions += len(rows)
    return f"{len(accounts)} accounts, {total_positions} positions"


if __name__ == "__main__":
    from common import run

    run("brokerage", main)
