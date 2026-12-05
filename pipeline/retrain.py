"""weekly: retrains the stock predictor's ranker on data up to today, and only swaps it in if it earns it

the challenger and the live model are both scored on the last 13 weeks, which neither trained on.
the challenger only replaces the live model when it ranks those weeks better (or the live one has
gone stale). every run is logged to model_versions either way.
"""

import json
import os
import subprocess
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path

PREDICTOR = Path(os.environ.get("PREDICTOR_DIR", "stock-predictor"))


def main() -> str:
    from common import download_model, upload_model, upsert

    # fresh prices up to today, the download's end date rolls forward by itself
    subprocess.run([sys.executable, "scripts/download_data.py"], cwd=PREDICTOR, check=True)

    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        args = [sys.executable, "scripts/retrain_weekly.py", "--out", str(tmp / "out")]
        # the live model's lagged twin, the fair one to compare against
        champion = download_model("ranker_lagged.joblib")
        if champion:
            (tmp / "champion.joblib").write_bytes(champion)
            args += ["--champion", str(tmp / "champion.joblib")]
        subprocess.run(args, cwd=PREDICTOR, check=True)

        out = tmp / "out"
        result = json.loads((out / "result.json").read_text())
        if result["promoted"]:
            upload_model("ranker.joblib", (out / "ranker.joblib").read_bytes())
            upload_model("ranker_lagged.joblib", (out / "ranker_lagged.joblib").read_bytes())

    upsert("model_versions", [{
        "id": datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S"),
        "kind": result["kind"],
        "train_start": result["train_start"],
        "train_end": result["train_end"],
        "train_rows": result["train_rows"],
        "challenger_ic": result["challenger_ic"],
        "champion_ic": result["champion_ic"],
        "promoted": result["promoted"],
        "reason": result["reason"],
        "check_weeks": result["check_weeks"],
    }])
    return ("promoted: " if result["promoted"] else "kept the live model: ") + result["reason"]


if __name__ == "__main__":
    from common import run

    run("retrain", main)
