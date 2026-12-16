"""the ship gate has to see every changed file, quoted, odd, renamed and uppercase names included"""

import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

# the gate script lives in scripts/ at the repo root, one level above pipeline
GATE = Path(__file__).resolve().parents[2] / "scripts" / "ship-gate.sh"


# runs git in a repo, with a fixed identity so commits work on any runner
def git(repo: Path, *args: str) -> str:
    env = {**os.environ, "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@t", "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@t"}
    return subprocess.run(["git", *args], cwd=repo, env=env, check=True, capture_output=True, text=True).stdout


class ShipGateTest(unittest.TestCase):
    # a repo with one commit on main, the base the branch is judged against
    def setUp(self):
        self.repo = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.repo, True)
        git(self.repo, "init", "-q")
        (self.repo / "README.md").write_text("base\n")
        for name in ("src/lib/markdown.ts", "supabase/functions/x/index.ts"):
            (self.repo / name).parent.mkdir(parents=True, exist_ok=True)
            (self.repo / name).write_text("old\n")
        git(self.repo, "add", "-A")
        git(self.repo, "commit", "-q", "-m", "base")
        self.base = git(self.repo, "rev-parse", "HEAD").strip()

    # commits whatever is staged and returns the new commit id
    def commit(self) -> str:
        git(self.repo, "add", "-A")
        git(self.repo, "commit", "-q", "-m", "branch")
        return git(self.repo, "rev-parse", "HEAD").strip()

    # writes the given files, commits them and runs the gate on the diff
    def gate(self, files: dict[str, str]) -> dict[str, list[str]]:
        for name, text in files.items():
            path = self.repo / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(text.encode())
        return self.run_gate(self.commit())

    # runs the gate script inside the throwaway repo, that's where the diff lives
    def run_gate(self, sha: str) -> dict[str, list[str]]:
        out = subprocess.run(["bash", str(GATE), self.base, sha], cwd=self.repo, check=True, capture_output=True, text=True).stdout
        verdicts: dict[str, list[str]] = {"refuse": [], "careful": [], "safe": []}
        for line in out.splitlines():
            kind, name = line.split("\t", 1)
            verdicts[kind].append(name)
        return verdicts

    # a quoted name used to slip past the careful list, it now gets held
    def test_quoted_name_is_held(self):
        v = self.gate({'supabase/functions/q"uote/index.ts': "x\n"})
        self.assertEqual(v["careful"], ['supabase/functions/q"uote/index.ts'])
        self.assertEqual(v["safe"], [])

    # a name with non-ascii characters is held for me too
    def test_non_ascii_name_is_held(self):
        v = self.gate({"src/lib/café.ts": "x\n"})
        self.assertEqual(v["careful"], ["src/lib/caf??.ts"])
        self.assertEqual(v["safe"], [])

    # a backslash or a newline in a name is held, and shown on one line
    def test_backslash_and_newline_are_held(self):
        v = self.gate({"src/back\\slash.ts": "x\n", "src/new\nline.ts": "x\n"})
        self.assertEqual(sorted(v["careful"]), ["src/back\\slash.ts", "src/new?line.ts"])

    # refuse wins over odd: a quoted name ending in .so is refused, not just held
    def test_odd_name_on_the_refuse_list_is_refused(self):
        v = self.gate({'bad"name.so': "x\n", 'src/model"x.pkl': "x\n"})
        self.assertEqual(sorted(v["refuse"]), ['bad"name.so', 'src/model"x.pkl'])
        self.assertEqual(v["careful"], [])

    # uppercase extensions can't dodge the refuse list
    def test_uppercase_refuse_names_are_refused(self):
        v = self.gate({"src/Model.PKL": "x\n", "src/weights.Pt": "x\n", "src/data.Pickle": "x\n"})
        self.assertEqual(sorted(v["refuse"]), ["src/Model.PKL", "src/data.Pickle", "src/weights.Pt"])

    # the new weight and pickle extensions are refused too
    def test_model_weight_extensions_are_refused(self):
        names = ["src/a.pth", "src/a.bin", "src/a.dill", "src/a.npy", "src/a.joblib"]
        v = self.gate({n: "x\n" for n in names})
        self.assertEqual(sorted(v["refuse"]), sorted(names))

    # native libs and other model formats are refused too, including versioned .so files
    def test_native_libs_and_other_weights_are_refused(self):
        names = ["src/a.onnx", "src/a.safetensors", "src/a.wasm", "src/a.node", "lib/a.so.1", "a.whl"]
        v = self.gate({n: "x\n" for n in names})
        self.assertEqual(sorted(v["refuse"]), sorted(names))

    # env files feed the build, so any of them waits for me
    def test_env_files_wait(self):
        names = [".env.production", "src/.env.local", ".eslintrc.cjs"]
        v = self.gate({n: "x\n" for n in names})
        self.assertEqual(sorted(v["careful"]), sorted(names))

    # moving a careful file out of its folder still shows the old path, so it still waits for me
    def test_renamed_careful_file_is_held_by_its_old_path(self):
        git(self.repo, "mv", "src/lib/markdown.ts", "src/lib/md.ts")
        v = self.run_gate(self.commit())
        self.assertIn("src/lib/markdown.ts", v["careful"])
        self.assertIn("src/lib/md.ts", v["safe"])

    # a file moved out of supabase/ still shows its old path under supabase/
    def test_file_moved_out_of_supabase_is_held(self):
        (self.repo / "src").mkdir(exist_ok=True)
        git(self.repo, "mv", "supabase/functions/x/index.ts", "src/x.ts")
        v = self.run_gate(self.commit())
        self.assertIn("supabase/functions/x/index.ts", v["careful"])
        self.assertIn("src/x.ts", v["safe"])

    # the files on the careful list still wait for me
    def test_normal_careful_path_waits(self):
        v = self.gate({"src/lib/markdown.ts": "x\n", "supabase/migrations/20261215000002_x.sql": "x\n"})
        self.assertEqual(sorted(v["careful"]), ["src/lib/markdown.ts", "supabase/migrations/20261215000002_x.sql"])
        self.assertEqual(v["safe"], [])

    # build, tool config and the newly listed ui and pwa files wait for me
    def test_build_config_and_listed_ui_files_wait(self):
        names = [
            "vitest.config.ts", "tailwind.config.js", "postcss.config.cjs", "tsconfig.app.json", ".babelrc",
            "public/manifest.webmanifest", "src/components/AppLink.tsx", "src/components/tiles/ReportTile.tsx",
            "src/components/tiles/PostingsTile.tsx", "src/components/tiles/InterviewTile.tsx", "src/components/tiles/ShipsTile.tsx",
            "pipeline/predictor.lock",
        ]
        v = self.gate({n: "x\n" for n in names})
        self.assertEqual(sorted(v["careful"]), sorted(names))
        self.assertEqual(v["safe"], [])

    # ordinary ui files keep going live on their own
    def test_normal_safe_path_is_safe(self):
        v = self.gate({"src/components/Tile.tsx": "x\n", "src/components/tiles/GolfTile.tsx": "x\n"})
        self.assertEqual(sorted(v["safe"]), ["src/components/Tile.tsx", "src/components/tiles/GolfTile.tsx"])
        self.assertEqual(v["careful"], [])

    # compiled python is refused, even inside a careful folder
    def test_refused_file_is_refused(self):
        v = self.gate({"pipeline/__pycache__/x.cpython-313.pyc": "x\n"})
        self.assertEqual(v["refuse"], ["pipeline/__pycache__/x.cpython-313.pyc"])


if __name__ == "__main__":
    unittest.main()
