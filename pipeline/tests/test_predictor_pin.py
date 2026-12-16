"""the predictor pin has to be one full commit id, the workflows refuse anything else"""

import re
import unittest
from pathlib import Path

LOCK = Path(__file__).resolve().parents[1] / "predictor.lock"


class PredictorPinTest(unittest.TestCase):
    # the lock file holds exactly one 40 character lowercase hex commit id
    def test_lock_holds_one_full_commit_id(self):
        value = "".join(LOCK.read_text().split())
        self.assertRegex(value, r"^[0-9a-f]{40}$")


if __name__ == "__main__":
    unittest.main()
