"""weekly: retrains the stock predictor on fresh data and uploads the new one week model

it reuses stock-predictor's own scripts (download, build features, train), so the method,
the leakage checks and the model selection all stay exactly the same as in that project.
"""

import os
import subprocess
import sys
from pathlib import Path

PREDICTOR = Path(os.environ.get("PREDICTOR_DIR", "stock-predictor"))


def main() -> str:
    from common import upload_model

    # the three steps from stock-predictor's readme, run inside its checkout
    for script in ("download_data.py", "build_features.py", "train_model.py"):
        subprocess.run([sys.executable, f"scripts/{script}"], cwd=PREDICTOR, check=True)

    uploaded = []
    for horizon in ("1d", "1w", "1m"):
        path = PREDICTOR / "models" / f"direction_model_{horizon}.joblib"
        upload_model(path.name, path.read_bytes())
        uploaded.append(horizon)
    upload_model("metrics.json", (PREDICTOR / "models" / "metrics.json").read_bytes())
    return f"retrained {', '.join(uploaded)}"


if __name__ == "__main__":
    from common import run

    run("retrain", main)
