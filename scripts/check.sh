#!/bin/sh
# SPDX-License-Identifier: Apache-2.0
#
# Run locally what CI runs (.github/workflows/ci.yml).
#   scripts/check.sh           everything; the macOS app build only on macOS
#   scripts/check.sh --no-app  skip the macOS app build
set -eu
cd "$(dirname "$0")/.."
app=1
[ "${1:-}" = "--no-app" ] && app=0

step() { printf '\n== %s\n' "$1"; }

step "format";  cargo fmt --all --check
step "lint";    cargo clippy --workspace --all-targets -- -D warnings
step "build";   cargo build --workspace --all-targets
step "test";    cargo test --workspace
step "headers"; scripts/check-headers.sh
step "secrets"; scripts/check-secrets.sh
if [ "$app" -eq 1 ] && [ "$(uname -s)" = Darwin ]; then
  step "macOS app"
  xcodebuild -project apps/TalosMac/TalosMac.xcodeproj -scheme TalosMac -configuration Debug \
    -destination 'platform=macOS' -derivedDataPath target/xcode build -quiet CODE_SIGNING_ALLOWED=NO
fi
printf '\nAll checks passed.\n'
