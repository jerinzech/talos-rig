#!/bin/sh
# SPDX-License-Identifier: Apache-2.0
#
# Fail if a tracked source file lacks the SPDX header (AGENTS.md, Conventions).
# The header is the first line, or the second when the first is a #! line.
set -eu
cd "$(dirname "$0")/.."
expected='SPDX-License-Identifier: Apache-2.0'
missing=0
for f in $( { git ls-files '*.rs' '*.swift' '*.js' '*.css' '*.sh' '*.yml'; git ls-files .githooks; } | sort -u); do
  [ -f "$f" ] || continue
  first=$(sed -n 1p "$f")
  case "$first" in '#!'*) line=$(sed -n 2p "$f") ;; *) line=$first ;; esac
  case "$line" in *"$expected"*) ;; *) echo "missing SPDX header: $f"; missing=1 ;; esac
done
[ "$missing" -eq 0 ] && echo "headers: ok"
exit "$missing"
