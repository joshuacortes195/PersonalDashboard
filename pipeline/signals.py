"""nightly: runs my stock predictor's model on every ticker i hold or watch and saves the signals

the model code comes from the stock-predictor repo, which the github action checks out next to this one.
the retrained model is pulled from the private models bucket when there is one, otherwise the copy
committed in stock-predictor is used.
"""

import io
import os
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from strategy import THRESHOLD, decide, summarize

# where the github action puts the stock predictor checkout
PREDICTOR = Path(os.environ.get("PREDICTOR_DIR", "stock-predictor"))
# the one week model, it answers "will this be higher in 5 trading days"
HORIZON = "1w"


# average headline mood over the last three days, scored with vader, None when there's no news
def headline_mood(symbol: str, news: list[dict], analyzer) -> float | None:
    cutoff = (datetime.now(timezone.utc) - timedelta(days=3)).isoformat()
    scores = [analyzer.polarity_scores(n["headline"])["compound"] for n in news if n["symbol"] == symbol and n["published_at"] >= cutoff]
    return round(sum(scores) / len(scores), 3) if scores else None


# loads the newest model, from the bucket first and the committed copy second
def load_model():
    import joblib

    from common import download_model

    data = download_model(f"direction_model_{HORIZON}.joblib")
    if data:
        return joblib.load(io.BytesIO(data))
    return joblib.load(PREDICTOR / "models" / f"direction_model_{HORIZON}.joblib")


def main() -> str:
    sys.path.insert(0, str(PREDICTOR / "src"))
    from stock_predictor.data import fetch_market_context, fetch_recent_ohlcv
    from stock_predictor.features import latest_feature_row
    from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

    from common import select, upsert

    held = {r["symbol"] for r in select("holdings", {"select": "symbol"})}
    watched = {r["symbol"] for r in select("watchlist", {"select": "symbol"})}
    # funds and money market lines can't be modeled, the predictor needs a normal stock history
    symbols = sorted(s for s in held | watched if s.isalpha() and len(s) <= 5)
    news = select("news", {"select": "symbol,headline,published_at", "order": "published_at.desc", "limit": "2000"})

    model = load_model()
    market = fetch_market_context(period="1y")
    analyzer = SentimentIntensityAnalyzer()
    today = date.today().isoformat()

    rows, skipped = [], []
    for symbol in symbols:
        try:
            features = latest_feature_row(fetch_recent_ohlcv(symbol, period="1y"), market)
        except Exception:  # noqa: BLE001, a ticker with too little history is just skipped
            skipped.append(symbol)
            continue
        prob = float(model.predict_proba(features.to_frame().T)[0, 1])
        mood = headline_mood(symbol, news, analyzer)
        action = decide(prob, mood)
        rows.append({
            "symbol": symbol,
            "as_of": today,
            "horizon": HORIZON,
            "prob_up": round(prob, 4),
            "threshold": THRESHOLD,
            "sentiment": mood,
            "action": action,
            "summary": summarize(symbol, prob, mood, action),
        })
    upsert("signals", rows)
    return f"{len(rows)} signals" + (f", skipped {', '.join(skipped)}" if skipped else "")


if __name__ == "__main__":
    from common import run

    run("signals", main)
