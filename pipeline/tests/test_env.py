"""the stock predictor's scripts must never inherit the database key or the broker keys"""

import os
import subprocess
import sys
import unittest
from pathlib import Path
from unittest import mock

# lets the test import retrain from the pipeline folder
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import retrain  # noqa: E402

# fake values, the real keys never go near a test
SECRETS = {
    "SUPABASE_SERVICE_ROLE_KEY": "test-service-role",
    "ALPACA_SECRET_KEY": "test-alpaca",
    "SNAPTRADE_CONSUMER_KEY": "test-snaptrade",
}


class PredictorEnvTest(unittest.TestCase):
    # puts the fake secrets into this process's environment for each test
    def setUp(self):
        patcher = mock.patch.dict(os.environ, SECRETS)
        patcher.start()
        self.addCleanup(patcher.stop)

    # the environment the predictor gets has none of the secrets in it
    def test_child_env_drops_every_secret(self):
        env = retrain.predictor_env()
        for name in SECRETS:
            self.assertNotIn(name, env)

    # a real child process can't see the key either
    def test_real_child_process_cannot_see_the_key(self):
        probe = "import os; print(sorted(k for k in os.environ if k in %r))" % (list(SECRETS),)
        out = subprocess.run([sys.executable, "-c", probe], env=retrain.predictor_env(), capture_output=True, text=True, check=True)
        self.assertEqual(out.stdout.strip(), "[]")

    # every predictor run goes through the scrubbed environment
    def test_predictor_runs_use_the_scrubbed_env(self):
        with mock.patch.object(retrain.subprocess, "run") as run:
            retrain.run_predictor(["scripts/download_data.py"])
        self.assertNotIn("SUPABASE_SERVICE_ROLE_KEY", run.call_args.kwargs["env"])
        self.assertEqual(run.call_args.kwargs["cwd"], retrain.PREDICTOR)


if __name__ == "__main__":
    unittest.main()
