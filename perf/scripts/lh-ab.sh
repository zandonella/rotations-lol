#!/usr/bin/env bash
# Interleaved A/B/C Lighthouse runs with applied (devtools) throttling.
# Usage: perf/scripts/lh-ab.sh <prefix> "<labelA>:<port>" "<labelB>:<port>" ...
# Each run visits every build in turn so machine drift hits all builds equally.
set -uo pipefail
export MSYS_NO_PATHCONV=1
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PREFIX="$1"; shift
declare -A URLS=( [home]="/" [sales]="/sales" [item]="/skins/academy-ahri-103006" )
for spec in "$@"; do mkdir -p "$ROOT/perf/raw/$PREFIX-${spec%%:*}"; done
for form in mobile desktop; do for name in ${LH_NAMES:-home sales item}; do for n in 1 2 3 4 5; do
  for spec in "$@"; do
    label="${spec%%:*}"; port="${spec##*:}"
    extra="--throttling-method=devtools"; [ "$form" = desktop ] && extra="$extra --preset=desktop"
    out="$(cygpath -m "$ROOT/perf/raw/$PREFIX-$label")/$form-$name-$n.json"
    "$LH_BIN" "http://localhost:$port${URLS[$name]}" $extra --only-categories=performance --output=json --output-path="$out" \
      --blocked-url-patterns="*umami.rotations.lol*" --chrome-flags="--headless=new" --quiet || echo "FAILED $label $form $name $n"
    echo "$label $form $name $n done"
  done
done; done; done
