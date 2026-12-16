"""nightly: ranks every s&p 500 stock (plus anything i hold or watch) with my stock predictor's weekly ranker

the model code comes from the stock-predictor repo, checked out at the commit pinned in pipeline/predictor.lock, next to this one.
the live model is pulled from the private models bucket and checked against its sha256 before it's loaded.
no model in the bucket is a loud failure, there's no fallback copy.
"""

import io
import os
import sys
from datetime import date, timedelta
from pathlib import Path

# where the github action puts the stock predictor checkout
PREDICTOR = Path(os.environ.get("PREDICTOR_DIR", "stock-predictor"))
# nightly rankings older than this get cleared out, the weekly picks keep the history
KEEP_DAYS = 45


# loads the live ranker from the bucket, only after its sha256 matches, a missing or changed file stops here
def load_model():
    import joblib

    from common import download_checked_model

    data = download_checked_model("ranker.joblib")
    if data is None:
        raise RuntimeError("no live ranker in the models bucket, run the retrain first")
    return joblib.load(io.BytesIO(data))


# my own tickers that aren't in the s&p 500, funds and money market lines can't be ranked
def my_extras(universe: set[str]) -> list[str]:
    from common import select

    held = {r["symbol"] for r in select("holdings", {"select": "symbol"})}
    watched = {r["symbol"] for r in select("watchlist", {"select": "symbol"})}
    return sorted(s for s in (held | watched) - universe if s.replace("-", "").isalpha() and len(s) <= 5)


# turns the ranked table into database rows
def to_rows(ranked, universe: set[str]) -> list[dict]:
    total = len(ranked)
    return [{
        "as_of": str(r.date.date()),
        "symbol": r.Ticker,
        "rank": int(r.rank),
        "total": total,
        "percentile": round(float(r.percentile), 4),
        "score": round(float(r.score), 6),
        "sector": None if r.sector == "Unknown" else str(r.sector),
        "reasons": list(r.reasons),
        "in_universe": r.Ticker in universe,
    } for r in ranked.itertuples()]


def main() -> str:
    sys.path.insert(0, str(PREDICTOR / "src"))
    from stock_predictor.data import fetch_market_context, fetch_recent_panel, get_sp500_constituents
    from stock_predictor.ranking import daily_features, latest_cross_section, rank_universe

    from common import delete, upsert

    constituents = get_sp500_constituents()
    universe = {c["symbol"] for c in constituents}
    extras = my_extras(universe)

    # two years of prices covers the one year windows with room to spare
    panel = fetch_recent_panel(sorted(universe) + extras, period="2y")
    market = fetch_market_context(period="2y")
    cross = latest_cross_section(daily_features(panel, market), constituents)
    ranked = rank_universe(load_model(), cross)

    rows = to_rows(ranked, universe)
    for i in range(0, len(rows), 500):
        upsert("rankings", rows[i:i + 500])
    delete("rankings", {"as_of": f"lt.{(date.today() - timedelta(days=KEEP_DAYS)).isoformat()}"})

    as_of = rows[0]["as_of"] if rows else "none"
    top = ", ".join(r["symbol"] for r in rows[:5])
    return f"ranked {len(rows)} stocks as of {as_of}, top 5: {top}"


if __name__ == "__main__":
    from common import run

    run("signals", main)
