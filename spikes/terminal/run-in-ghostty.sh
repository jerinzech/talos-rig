#!/bin/sh
# SPDX-License-Identifier: Apache-2.0
#
# T-004 proof in the real Ghostty app: the shell lives in a background core,
# a Ghostty window only attaches to it.
#
#   spikes/terminal/run-in-ghostty.sh        open a Ghostty window attached to the session
#   spikes/terminal/run-in-ghostty.sh stop   end the session (the core and its shell)
#
# Try it: run, type `export X=1; echo $$`, quit that Ghostty window (Cmd+Q),
# run again: the earlier output is back, `echo $$ $X` shows the same shell.
# Resize the window and run `stty size`. Needs Ghostty 1.4 in /Applications.
set -eu
here="$(cd "$(dirname "$0")" && pwd -P)"
sock="${TMPDIR:-/tmp}/talos-terminal-spike.sock"

if [ "${1:-}" = stop ]; then
  pid="$(cat "${sock%.sock}.pid" 2>/dev/null || true)"
  [ -n "$pid" ] && kill "$pid" && echo "session ended"
  exit 0
fi

(cd "$here" && cargo build -q --release)
attach="$here/../../target/spikes/terminal/release/talos-attach"
open -n -a Ghostty --env="TALOS_SPIKE_SOCK=$sock" --args \
  --command="$attach" --confirm-close-surface=false --quit-after-last-window-closed=true
