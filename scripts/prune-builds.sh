#!/bin/sh
# SPDX-License-Identifier: Apache-2.0
#
# Remove old build output that collects in target/ (Cargo and Xcode).
# Only touches this repository's target/ folder. Everything removed is rebuilt on demand.
#
#   scripts/prune-builds.sh            remove build output untouched for 7 days
#   scripts/prune-builds.sh --dry-run  list what would be removed
#   TALOS_PRUNE_DAYS=3 scripts/prune-builds.sh
#   TALOS_PRUNE_MAX_MB=4096            if target/ is still larger, also remove anything older than 1 day
set -eu

days="${TALOS_PRUNE_DAYS:-7}"
max_mb="${TALOS_PRUNE_MAX_MB:-4096}"
dry=0
[ "${1:-}" = "--dry-run" ] && dry=1

root="$(cd "$(dirname "$0")/.." && pwd -P)"
target="$root/target"
[ -d "$target" ] || exit 0
[ -f "$root/Cargo.toml" ] || { echo "prune-builds: not the repository root: $root" >&2; exit 1; }

remove() {
  if [ "$dry" -eq 1 ]; then echo "would remove: ${1#"$root"/}"; else rm -rf -- "$1"; fi
}

# An entry is old when nothing inside it changed in the last $1 days.
is_old() {
  [ -z "$(find "$1" -newermt "-$2 days" -print -quit 2>/dev/null)" ]
}

prune() {
  age="$1"
  # Cargo: per-crate artifacts in each profile, plus editor check folders (flycheck*, rust-analyzer).
  for profile in "$target"/*/; do
    profile="${profile%/}"
    case "$(basename "$profile")" in xcode) continue ;; esac
    for sub in deps incremental build .fingerprint examples; do
      [ -d "$profile/$sub" ] || continue
      for entry in "$profile/$sub"/*; do
        [ -e "$entry" ] || continue
        if is_old "$entry" "$age"; then remove "$entry"; fi
      done
    done
    case "$(basename "$profile")" in
      flycheck*|rust-analyzer) if is_old "$profile" "$age"; then remove "$profile"; fi ;;
    esac
  done
  # Xcode: derived data in target/xcode, one folder at a time (Build, Index.noindex, ModuleCache.noindex, ...).
  if [ -d "$target/xcode" ]; then
    for entry in "$target/xcode"/*; do
      [ -e "$entry" ] || continue
      if is_old "$entry" "$age"; then remove "$entry"; fi
    done
  fi
}

prune "$days"

size_mb="$(du -sm "$target" | cut -f1)"
if [ "$size_mb" -gt "$max_mb" ]; then
  echo "prune-builds: target/ is ${size_mb} MB (limit ${max_mb} MB); removing anything older than 1 day" >&2
  prune 1
fi
