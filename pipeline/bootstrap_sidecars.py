"""writes the sha256 sidecars for the live rankers, for models uploaded before sidecars existed

dry run by default, it only prints what it would write. add --real to write to the models bucket.
a sidecar that's already there is left alone, and the keys are never printed.
"""

import sys

from common import download_model, model_digest, upload_model

# the two live models retrain uploads, each gets its own sidecar
NAMES = ("ranker.joblib", "ranker_lagged.joblib")


# walks the models, writing a missing sidecar when real is set and only reporting otherwise
def bootstrap(real: bool, fetch=download_model, put=upload_model) -> list[str]:
    lines = []
    for name in NAMES:
        data = fetch(name)
        if data is None:
            lines.append(f"{name}: no model in the bucket, nothing to do")
            continue
        sidecar = f"{name}.sha256"
        # never overwrite a sidecar that's already there
        if fetch(sidecar) is not None:
            lines.append(f"{name}: {sidecar} already there, left alone")
            continue
        digest = model_digest(data)
        # the write only happens with --real
        if real:
            put(sidecar, (digest + "\n").encode())
        lines.append(f"{name}: {'wrote' if real else 'would write'} {sidecar} {digest}")
    return lines


if __name__ == "__main__":
    real = "--real" in sys.argv
    for line in bootstrap(real):
        print(line)
    if not real:
        print("dry run, nothing written. add --real to write the missing sidecars")
