"""keeps the stock predictor's ranker learning

weekly (no flag): retrains on data up to today and only swaps it in if it earns it. the challenger and
the live model are both scored on the last 13 weeks, which neither trained on, and the challenger only
replaces the live model when it ranks those weeks better (or the live one has gone stale).

nightly (--nightly): on the night a new week's result comes in, refits the live model on everything
known with the same recipe, so it learns right away instead of waiting for saturday. a refit that barely
agrees with the current model gets thrown away.

every weekly run and every nightly refit is logged to model_versions.
"""

import json
import os
import subprocess
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path

PREDICTOR = Path(os.environ.get("PREDICTOR_DIR", "stock-predictor"))

# the only variables the stock predictor's scripts get, so the database key and broker keys never reach them
CHILD_ENV_KEYS = ("PATH", "HOME", "USER", "LANG", "LC_ALL", "LC_CTYPE", "TMPDIR", "TZ", "XDG_CACHE_HOME",
                  "SSL_CERT_FILE", "REQUESTS_CA_BUNDLE", "PYTHONPATH", "PYTHONHOME", "PYTHONUTF8", "PYTHONIOENCODING")


# builds the environment for the predictor's scripts from an allow list, anything else stays here
def predictor_env() -> dict:
    env = {k: os.environ[k] for k in CHILD_ENV_KEYS if k in os.environ}
    # no .pyc files get written into the checkout
    env["PYTHONDONTWRITEBYTECODE"] = "1"
    return env


# runs one of the predictor's scripts in its checkout with the scrubbed environment
def run_predictor(args: list[str]) -> None:
    subprocess.run(args, cwd=PREDICTOR, check=True, env=predictor_env())


# the nightly refit: relearns from newly known results and swaps in if the ranking still makes sense
def nightly() -> str:
    from common import download_checked_model, upload_model_with_digest, upsert

    run_predictor([sys.executable, "scripts/download_data.py"])
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        args = [sys.executable, "scripts/refit_nightly.py", "--out", str(tmp / "out")]
        # only a model that matches its sha256 gets handed to the predictor's loader
        current = download_checked_model("ranker.joblib")
        if current:
            (tmp / "current.joblib").write_bytes(current)
            args += ["--current", str(tmp / "current.joblib")]
        run_predictor(args)
        result = json.loads((tmp / "out" / "result.json").read_text())
        if result["refit"]:
            upload_model_with_digest("ranker.joblib", (tmp / "out" / "ranker.joblib").read_bytes())
    # quiet nights only show on the status strip
    if not result["new"]:
        return result["reason"]

    upsert("model_versions", [{
        "id": datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S"),
        "mode": "nightly",
        "kind": result["kind"],
        "train_start": result["train_start"],
        "train_end": result["train_end"],
        "train_rows": result["train_rows"],
        "promoted": result["refit"],
        "reason": result["reason"],
    }])
    return result["reason"]


def main() -> str:
    from common import download_checked_model, upload_model_with_digest, upsert

    # fresh prices up to today, the download's end date rolls forward by itself
    run_predictor([sys.executable, "scripts/download_data.py"])

    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        args = [sys.executable, "scripts/retrain_weekly.py", "--out", str(tmp / "out")]
        # the live model's lagged twin, the fair one to compare against
        champion = download_checked_model("ranker_lagged.joblib")
        if champion:
            (tmp / "champion.joblib").write_bytes(champion)
            args += ["--champion", str(tmp / "champion.joblib")]
        run_predictor(args)

        out = tmp / "out"
        result = json.loads((out / "result.json").read_text())
        if result["promoted"]:
            upload_model_with_digest("ranker.joblib", (out / "ranker.joblib").read_bytes())
            upload_model_with_digest("ranker_lagged.joblib", (out / "ranker_lagged.joblib").read_bytes())

    upsert("model_versions", [{
        "id": datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S"),
        "mode": "weekly",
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

    if "--nightly" in sys.argv:
        run("learn", nightly)
    else:
        run("retrain", main)
