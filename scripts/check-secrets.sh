#!/bin/sh
# SPDX-License-Identifier: Apache-2.0
#
# Fail if a secret is committed, anywhere in Git history, using gitleaks.
# Uses gitleaks from PATH, otherwise a pinned, checksum-verified copy in target/tools/
# (nothing is installed on the machine).
set -eu
cd "$(dirname "$0")/.."
version=8.30.1

if command -v gitleaks >/dev/null 2>&1; then
  bin=gitleaks
else
  os=$(uname -s | tr '[:upper:]' '[:lower:]')
  case "$(uname -m)" in arm64|aarch64) arch=arm64 ;; x86_64|amd64) arch=x64 ;; *) echo "unsupported machine" >&2; exit 2 ;; esac
  dir="target/tools/gitleaks-$version"
  bin="$dir/gitleaks"
  if [ ! -x "$bin" ]; then
    mkdir -p "$dir"
    asset="gitleaks_${version}_${os}_${arch}.tar.gz"
    base="https://github.com/gitleaks/gitleaks/releases/download/v$version"
    curl -fsSL -o "$dir/$asset" "$base/$asset"
    curl -fsSL -o "$dir/checksums.txt" "$base/gitleaks_${version}_checksums.txt"
    want=$(grep " $asset\$" "$dir/checksums.txt" | cut -d' ' -f1)
    if command -v sha256sum >/dev/null 2>&1; then got=$(sha256sum "$dir/$asset" | cut -d' ' -f1); else got=$(shasum -a 256 "$dir/$asset" | cut -d' ' -f1); fi
    if [ -z "$want" ] || [ "$want" != "$got" ]; then echo "gitleaks checksum mismatch" >&2; rm -f "$dir/$asset"; exit 2; fi
    tar -xzf "$dir/$asset" -C "$dir" gitleaks
    rm -f "$dir/$asset"
  fi
fi

"$bin" git --redact --no-banner --exit-code 1 .
