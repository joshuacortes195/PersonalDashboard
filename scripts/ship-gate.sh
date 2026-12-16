#!/usr/bin/env bash
# decides what a branch's changed files do on the way to main: refuse, hold for me, or safe to go live
# usage: scripts/ship-gate.sh <base> <sha>
# prints one line per changed file: refuse, careful or safe, a tab, then the name (odd characters shown as ?)
set -euo pipefail

# byte compares, so the ranges below mean plain ascii no matter what the runner's locale is
export LC_ALL=C

# every pattern below is lowercase and runs against the lowercased name, so Model.PKL can't slip past
# files a branch can never add or change, even when i force it: compiled python, pickles, model weights, native libs, pytest hooks
REFUSE_RE='(\.pyc$|(^|/)__pycache__/|(^|/)conftest\.py$|\.so$|\.joblib$|\.pkl$|\.pickle$|\.pt$|\.pth$|\.bin$|\.dill$|\.npy$|\.npz$|\.h5$|\.onnx$|\.safetensors$|\.ckpt$|\.pb$|\.dylib$|\.dll$|\.pyd$|\.node$|\.wasm$|\.whl$|\.egg$|\.so\.[0-9])'
# files that wait for me: the trading pipeline, login, database, build and deploy config, workflows and scripts
CAREFUL_RE='^(pipeline/|(.*/)?\.env[^/]*$|\.eslintrc[^/]*$|public/sw\.js$|public/manifest\.webmanifest$|index\.html$|(vite|vitest|postcss|tailwind|babel|eslint)\.config\.[cm]?[jt]s$|\.babelrc$|tsconfig[^/]*\.json$|package(-lock)?\.json$|\.npmrc$|vercel\.json$|supabase/|\.github/|scripts/|src/lib/(passkey|supabase|push|markdown|apps)\.ts$|src/data/build\.ts$|src/components/(login|applink)\.tsx$|src/components/tiles/(reporttile|postingstile|interviewtile|shipstile)\.tsx$)'
# anything outside plain printable ascii (newlines, tabs, non-ascii) or with a quote or backslash
ODD_RE='[^ -~]'

# a name with a quote, a backslash or any odd byte can't be trusted to match the lists, so it gets held
is_odd() {
  local name=$1
  [[ $name == *\"* || $name == *\\* || $name =~ $ODD_RE ]]
}

base=$1
sha=$2

# the raw names, nul separated, so git's quoting and newlines in a name can't hide a file from the checks.
# renames are off so a moved file shows its old path too, and that old path gets checked
list=$(mktemp)
trap 'rm -f "$list"' EXIT
git -c core.quotePath=false -c diff.renames=false diff -z --no-renames --name-only "$base...$sha" > "$list"

# reads each name as-is and puts a verdict on it
while IFS= read -r -d '' name; do
  # shown on one line, with anything odd turned into ?
  shown=$(printf '%s' "$name" | tr -c ' -~' '?')
  # the lowercased copy is what the lists read
  lower=$(printf '%s' "$name" | tr 'A-Z' 'a-z')
  # refuse is checked first, odd names included. a deleted file can't add anything, so it doesn't count here
  if [[ $lower =~ $REFUSE_RE ]] && git cat-file -e "$sha:$name" 2>/dev/null; then
    printf 'refuse\t%s\n' "$shown"
  # anything odd is held for me, the rest go against the careful list
  elif is_odd "$name" || [[ $lower =~ $CAREFUL_RE ]]; then
    printf 'careful\t%s\n' "$shown"
  else
    printf 'safe\t%s\n' "$shown"
  fi
done < "$list"
