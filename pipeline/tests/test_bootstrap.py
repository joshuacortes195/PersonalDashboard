"""the bootstrap writes only the missing sidecars, and only when told to"""

import sys
import unittest
from pathlib import Path

# lets the test import bootstrap_sidecars and common from the pipeline folder
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import bootstrap_sidecars  # noqa: E402
import common  # noqa: E402


class BootstrapTest(unittest.TestCase):
    # a fake bucket with a recording put, so nothing touches the real storage
    def setUp(self):
        self.objects = {"ranker.joblib": b"live", "ranker_lagged.joblib": b"lagged"}
        self.written = {}

    def put(self, name, data):
        self.written[name] = data

    # dry run reports the digests and writes nothing
    def test_dry_run_writes_nothing(self):
        lines = bootstrap_sidecars.bootstrap(False, fetch=self.objects.get, put=self.put)
        self.assertEqual(self.written, {})
        self.assertIn(f"ranker.joblib: would write ranker.joblib.sha256 {common.model_digest(b'live')}", lines)

    # real run writes the missing sidecar for each live model
    def test_real_run_writes_missing_sidecars(self):
        bootstrap_sidecars.bootstrap(True, fetch=self.objects.get, put=self.put)
        self.assertEqual(self.written["ranker.joblib.sha256"], (common.model_digest(b"live") + "\n").encode())
        self.assertEqual(self.written["ranker_lagged.joblib.sha256"], (common.model_digest(b"lagged") + "\n").encode())

    # a sidecar that's already there is never replaced
    def test_existing_sidecar_is_left_alone(self):
        self.objects["ranker.joblib.sha256"] = b"already"
        bootstrap_sidecars.bootstrap(True, fetch=self.objects.get, put=self.put)
        self.assertNotIn("ranker.joblib.sha256", self.written)
        self.assertIn("ranker_lagged.joblib.sha256", self.written)

    # a missing model is skipped, nothing gets a sidecar for it
    def test_missing_model_is_skipped(self):
        del self.objects["ranker_lagged.joblib"]
        lines = bootstrap_sidecars.bootstrap(True, fetch=self.objects.get, put=self.put)
        self.assertEqual(list(self.written), ["ranker.joblib.sha256"])
        self.assertIn("ranker_lagged.joblib: no model in the bucket, nothing to do", lines)


if __name__ == "__main__":
    unittest.main()
