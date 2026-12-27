"""shared helpers for the github action jobs: secrets and the supabase rest api"""

import hashlib
import os
import uuid
from datetime import datetime, timezone

import requests


# reads a secret from the environment, stops with a clear message when it's missing
def env(name: str) -> str:
    value = os.environ.get(name)
    if not value:
        raise SystemExit(f"Missing secret {name}")
    return value


# headers for the service key, which skips row level security
def _headers(extra: dict | None = None) -> dict:
    key = env("SUPABASE_SERVICE_ROLE_KEY")
    return {"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json", **(extra or {})}


# the rest url for one table
def _table(name: str) -> str:
    return f"{env('SUPABASE_URL')}/rest/v1/{name}"


# reads rows, query is postgrest style like {"select": "symbol"}
def select(table: str, query: dict | None = None) -> list[dict]:
    res = requests.get(_table(table), headers=_headers(), params=query or {"select": "*"}, timeout=30)
    res.raise_for_status()
    return res.json()


# inserts or updates rows by primary key
def upsert(table: str, rows: list[dict]) -> None:
    if not rows:
        return
    res = requests.post(_table(table), headers=_headers({"Prefer": "resolution=merge-duplicates"}), json=rows, timeout=60)
    res.raise_for_status()


# deletes rows matching a postgrest filter like {"account": "eq.123"}
def delete(table: str, filters: dict) -> None:
    res = requests.delete(_table(table), headers=_headers(), params=filters, timeout=30)
    res.raise_for_status()


# saves how a job went, the page shows it next to the tile
def record_status(source: str, ok: bool, message: str) -> None:
    upsert("sync_status", [{"source": source, "ok": ok, "message": message[:300], "ran_at": datetime.now(timezone.utc).isoformat()}])


# downloads a file from the private models bucket, None only when it isn't there yet.
# any other error stops the run, so an outage never looks like "no live model"
def download_model(name: str) -> bytes | None:
    # a new number on every read, so storage never hands back a cached copy from before tonight's upload
    fresh = {"cacheNonce": uuid.uuid4().hex}
    res = requests.get(f"{env('SUPABASE_URL')}/storage/v1/object/models/{name}", headers=_headers(), params=fresh, timeout=120)
    if res.ok:
        return res.content
    # storage answers a missing object with 400 or 404 and says not found in the body
    if res.status_code in (400, 404) and "not_found" in res.text.lower().replace(" ", "_"):
        return None
    raise RuntimeError(f"models bucket answered {res.status_code} for {name}")


# uploads a file to the private models bucket, replacing the old one
def upload_model(name: str, data: bytes) -> None:
    res = requests.post(
        f"{env('SUPABASE_URL')}/storage/v1/object/models/{name}",
        headers=_headers({"Content-Type": "application/octet-stream", "x-upsert": "true"}),
        data=data,
        timeout=300,
    )
    res.raise_for_status()


# the sha256 of a model file as hex, it's saved next to the file so the loader can check it
def model_digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


# uploads a model and its sha256 next to it, the sidecar is what signals checks before it loads anything
def upload_model_with_digest(name: str, data: bytes) -> None:
    upload_model(name, data)
    upload_model(f"{name}.sha256", (model_digest(data) + "\n").encode())


# downloads a model only when it matches its sha256 sidecar, None when there's no model yet
def download_checked_model(name: str) -> bytes | None:
    data = download_model(name)
    if data is None:
        return None
    # no sidecar or a mismatch means the file isn't the one that was uploaded, so it never gets loaded
    expected = download_model(f"{name}.sha256")
    if not expected:
        raise RuntimeError(f"{name} has no sha256 next to it, refusing to load it. run pipeline/bootstrap_sidecars.py --real once to write it")
    if model_digest(data) != expected.decode("ascii", "replace").strip().lower():
        raise RuntimeError(f"{name} doesn't match its sha256, refusing to load it")
    return data


# runs a job and records whether it worked, so a failure shows up on the dashboard
def run(source: str, job) -> None:
    try:
        message = job()
        record_status(source, True, message)
        print(message)
    except Exception as err:  # noqa: BLE001, any failure gets logged the same way
        record_status(source, False, str(err))
        raise
