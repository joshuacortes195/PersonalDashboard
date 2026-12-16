"""the live ranker only loads when its sha256 matches, a tampered file is refused before joblib runs"""

import io
import sys
import unittest
from pathlib import Path
from unittest import mock

# lets the test import signals and common from the pipeline folder
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import common  # noqa: E402
import signals  # noqa: E402


class ModelTrustTest(unittest.TestCase):
    # a fake bucket: a dict of object name to bytes, the same shape the download helper reads
    def bucket(self, objects: dict):
        return mock.patch("common.download_model", side_effect=objects.get)

    # a model whose bytes match its sidecar loads
    def test_matching_model_loads(self):
        good = b"good-model"
        fake_joblib = mock.MagicMock()
        objects = {"ranker.joblib": good, "ranker.joblib.sha256": common.model_digest(good).encode()}
        with mock.patch.dict(sys.modules, {"joblib": fake_joblib}), self.bucket(objects):
            signals.load_model()
        fake_joblib.load.assert_called_once()
        self.assertEqual(fake_joblib.load.call_args.args[0].getvalue(), good)

    # a tampered model is refused and joblib.load never runs on it
    def test_tampered_model_is_refused_before_load(self):
        good = b"good-model"
        objects = {"ranker.joblib": b"evil-pickle", "ranker.joblib.sha256": common.model_digest(good).encode()}
        fake_joblib = mock.MagicMock()
        with mock.patch.dict(sys.modules, {"joblib": fake_joblib}), self.bucket(objects):
            with self.assertRaises(RuntimeError):
                signals.load_model()
        fake_joblib.load.assert_not_called()

    # a model with no sidecar is refused, nothing gets loaded on trust
    def test_model_without_sidecar_is_refused(self):
        fake_joblib = mock.MagicMock()
        with mock.patch.dict(sys.modules, {"joblib": fake_joblib}), self.bucket({"ranker.joblib": b"model"}):
            with self.assertRaises(RuntimeError):
                signals.load_model()
        fake_joblib.load.assert_not_called()

    # no model in the bucket is a loud failure, the old checkout copy is never used
    def test_empty_bucket_fails_loudly(self):
        fake_joblib = mock.MagicMock()
        with mock.patch.dict(sys.modules, {"joblib": fake_joblib}), self.bucket({}):
            with self.assertRaises(RuntimeError):
                signals.load_model()
        fake_joblib.load.assert_not_called()

    # the digest is the plain sha256 hex, the same value the upload writes
    def test_digest_is_sha256_hex(self):
        self.assertEqual(common.model_digest(b"abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")


if __name__ == "__main__":
    unittest.main()
