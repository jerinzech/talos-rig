# Spike: terminal embedding and who owns the PTY (T-004)

Throwaway proof code for `docs/research/terminal-embedding.md`. Nothing outside `spikes/` uses it; it is its own Cargo workspace and builds into `target/spikes/terminal/`.

| Part | What it is |
|---|---|
| `talos-spike-core` | The core: owns one PTY and its shell, keeps the last 2 MB of output, accepts one attached client at a time over a Unix socket. Outlives every window. |
| `talos-attach` | The client a Ghostty surface runs as its command. Relays keys and output, sends the window size on start and on every resize (SIGWINCH). Starts the core if it is not running. |
| `talos-spike-bench` | Runs the client in a PTY, as Ghostty would, and checks reattach, resize and latency without a window. |
| `run-in-ghostty.sh` | The same in the real Ghostty app. |
| `swiftui/` | A SwiftUI app with an embedded Ghostty surface (GhosttyKit built from upstream commit `de9e64492`, unmodified) whose command is `talos-attach`. `build.sh` fetches Zig 0.17.0 into `target/tools/`, builds GhosttyKit and the app into `target/spikes/`. Needs Xcode 27 with the Metal Toolchain. |

## Run

```sh
cd spikes/terminal
cargo run --release --bin talos-spike-bench          # reattach, resize, latency
./run-in-ghostty.sh                                  # a real Ghostty window on the core's shell
./run-in-ghostty.sh stop                             # end the session

swiftui/build.sh                                     # GhosttyKit + the SwiftUI app (first build ~3 min)
TALOS_ATTACH=$PWD/../../target/spikes/terminal/release/talos-attach \
  ../../target/spikes/swiftui/TalosGhosttySpike      # a Ghostty view in a SwiftUI window
```

The app also takes `TALOS_SPIKE_INPUT` (typed once at start), `TALOS_SPIKE_RESIZE=W,H` and `TALOS_SPIKE_DUMP=<file>` (writes the visible screen text and quits), which the automated checks used.

Wire format: 1 byte kind (1 output, 2 input, 3 resize), 4 bytes big-endian length, payload. Resize payload is cols and rows as big-endian u16.
