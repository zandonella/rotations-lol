#!/usr/bin/env bash
# Usage: perf/scripts/measure.sh <label> [build=1]
# Builds (unless build=0), serves dist/ with nginx, records first-load sizes,
# the SEO fingerprint and 5 Lighthouse runs per config, then the medians.
set -euo pipefail
export MSYS_NO_PATHCONV=1
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"; cd "$ROOT"
LABEL="$1"; BUILD="${2:-1}"
[ "$BUILD" = 1 ] && npm run build > "perf/build-logs/build-$LABEL.log" 2>&1
node perf/scripts/first-load.mjs dist / /sales /skins/academy-ahri-103006 > "perf/raw/$LABEL-firstload.json"
node perf/scripts/seo-fingerprint.mjs dist > "perf/raw/$LABEL-seo.json"
bash perf/scripts/serve.sh 8080 || true
curl -sf localhost:8080/ -o /dev/null
bash perf/scripts/lh-run.sh "$LABEL" 5 8080 > "perf/build-logs/lh-$LABEL.log" 2>&1
node perf/scripts/summarize.mjs "perf/raw/$LABEL" > "perf/raw/$LABEL-summary.json"
echo MEASURED "$LABEL"
