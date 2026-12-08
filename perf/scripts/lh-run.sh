#!/usr/bin/env bash
# Usage: perf/scripts/lh-run.sh <label> [runs=5] [port=8080]
# Runs Lighthouse (mobile defaults, then --preset=desktop) against the three
# fixed test URLs on the nginx container from serve.sh. Raw JSON goes to
# perf/raw/<label>/. Needs LH_BIN (path to the lighthouse CLI) and CHROME_PATH.
set -euo pipefail
export MSYS_NO_PATHCONV=1
LABEL="$1"; RUNS="${2:-5}"; PORT="${3:-8080}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="$ROOT/perf/raw/$LABEL"; mkdir -p "$OUT"; OUT="$(cygpath -m "$OUT")"
declare -A URLS=( [home]="/" [sales]="/sales" [item]="/skins/academy-ahri-103006" )
for form in mobile desktop; do
  for name in home sales item; do
    for n in $(seq 1 "$RUNS"); do
      extra="${LH_EXTRA:-}"; [ "$form" = desktop ] && extra="$extra --preset=desktop"
      "$LH_BIN" "http://localhost:$PORT${URLS[$name]}" $extra \
        --only-categories=performance --output=json \
        --output-path="$OUT/$form-$name-$n.json" \
        --blocked-url-patterns="*umami.rotations.lol*" --chrome-flags="--headless=new" --quiet
      echo "$LABEL $form $name $n done"
    done
  done
done
