# Terminal embedding and who owns the PTY (T-004)

Answers OQ-12. Written 2026-12-29 on macOS 26 (arm64), Xcode 27.3, Ghostty 1.4.0, Ghostty `main` at `de9e644` (2026-12-29), libghostty-vt 1.1.0.

## Short answer

D-005 and D-008 can both hold. **The core owns the PTY; each Ghostty surface runs a tiny attach client as its command.** The client relays bytes and window size to the core over a local socket, the way `tmux attach` does. Upstream, unmodified Ghostty works this way today. Proven with running code, including a Ghostty surface inside a SwiftUI window: the shell survives the window and the app quitting, a new window gets the same shell and its output, resize reaches the shell, and the relay adds about 0.01 to 0.02 ms of input latency.

## What libghostty offers today

Sources relied on, with the versions they describe:

1. **libghostty-vt 1.1.0** (Dec 10, 2026; stable C ABI since 1.0.0 on Nov 6, 2026). Terminal emulation only: "you give it the bytes a program writes, and it processes and exposes the state of the terminal". Bytes "can come from anywhere: a pty, a network connection, a recording". No renderer; the host draws. Builds for macOS, Linux, Windows. https://lib.ghostty.org/ , https://lib.ghostty.org/vt/release-notes.html , https://mitchellh.com/writing/libghostty-1-0
2. **The full embedding API, `include/ghostty.h`** (the "embedded apprt", what Ghostty's own macOS app is built on, shipped as GhosttyKit). Checked in the source at `de9e644`: a surface is created with `ghostty_surface_config_s` (command, working directory, environment) and the only I/O backend in `src/termio/` is `Exec.zig`, which starts the command in a PTY that Ghostty owns. **There is no upstream way to feed a surface bytes from outside.** https://github.com/ghostty-org/ghostty/tree/main/include , https://github.com/ghostty-org/ghostty/tree/main/src/termio
3. **Forks add a "manual I/O" surface mode** (`GHOSTTY_SURFACE_IO_MANUAL`, `ghostty_surface_process_output`, an input write callback), for example manaflow-ai/ghostty used by cmux. Not upstream. https://github.com/evals-cr/manaflow-ai--cmux/blob/main/docs/ghostty-fork.md
4. **A GPU rendering library (`libghostty-<x>` "provide us with an OpenGL or Metal surface") is planned, not released.** https://mitchellh.com/writing/libghostty-is-coming
5. **Ghostty 1.4.0 release notes** (Oct 27, 2026): the project dropped its roadmap for a Windows GUI; libghostty-vt is the path for other platforms. https://ghostty.org/docs/install/release-notes/1-4-0

## Options

| | How | For | Against |
|---|---|---|---|
| **A. Attach client (recommended, proven)** | Core owns the PTY and shell. The Ghostty surface's command is `talos-attach <session>`, which relays bytes and SIGWINCH to the core. | Upstream Ghostty, unmodified. Full Ghostty rendering, fonts, input, IME, selection. Sessions survive the app (D-008). | Two PTYs per pane (cheap). Ghostty's automatic shell integration does not reach the real shell; the core must set it up. On reattach the core must restore the screen. |
| B. Fork with manual I/O | Patch the surface to take bytes from the host. | One PTY; no relay process. | A Ghostty fork to maintain and rebuild with every release. |
| C. libghostty-vt + own renderer | The app runs libghostty-vt fed by the core and draws cells itself (Metal/CoreText). | Total control; same code idea on Windows and Linux. | A terminal renderer to write and keep fast; that is the work D-005 wanted to avoid. |

## The proof

`spikes/terminal/` (own Cargo workspace; nothing else depends on it). See its README to run it.

- `talos-spike-core` opens a PTY (`openpty`), starts the shell as session leader, keeps the last 2 MB of output, serves one client at a time over a Unix socket, and outlives every client.
- `talos-attach` is what a Ghostty surface runs. It puts its own terminal in raw mode, sends the size on start and on SIGWINCH, relays keys and output, and starts the core if needed.
- On attach the core sends a terminal reset and then the replay, so a fresh view shows the screen again.

### Results

`talos-spike-bench` runs the client in a PTY exactly as Ghostty does (three runs, all passed):

| Check | Result |
|---|---|
| Reattach | Client killed with SIGHUP (window closed); a new client attached; the earlier output was replayed; `echo $$ $VAR` showed the same shell pid and the variable set before. |
| Resize | Setting the client's PTY to 132x43 reached the shell in the core in 2.5 to 3.3 ms, measured including one command round trip. |
| Input latency, 2000 one-byte round trips | Direct PTY: p50 0.010 to 0.015 ms, p99 0.015 to 0.031 ms. Through the core: p50 0.022 to 0.032 ms, p99 0.065 to 0.074 ms, max 0.33 ms. The relay adds roughly 0.01 to 0.02 ms, far below one frame (8.3 ms at 120 Hz). |

**In the real Ghostty 1.4.0 app** (a separate instance, `open -n -a Ghostty --args --command=talos-attach`): Ghostty ran the client through macOS `login`; the core's shell took Ghostty's window size (126x75, from the default 80x24); the Ghostty instance was quit and the shell (same pid) kept running and writing; a second Ghostty instance attached to the same shell. Ghostty's macOS app is itself a SwiftUI app on the embedding API in `ghostty.h`, so a GhosttyKit surface inside Talos takes the same code path.

**In Talos's own SwiftUI window** (`spikes/terminal/swiftui/`): GhosttyKit built from upstream `de9e64492` with Zig 0.17.0 and Xcode 27.3 (unmodified; 2.5 min build), embedded through `ghostty.h` in an `NSViewRepresentable`, surface command `talos-attach`. Checked by reading the surface's own screen text (`ghostty_surface_read_text`), since this session has no screen-recording or accessibility permission:

| Check | Result |
|---|---|
| First app run types `export PROOF=survives; echo first-run shell=$$` through Ghostty's input path, then quits | Screen showed `first-run shell=60421`; after the app quit, the core (pid 60420) and the shell kept running |
| Second app run types `echo second-run shell=$$ $PROOF` | Screen showed the first run's output (replayed) and `second-run shell=60421 survives`: same shell, same state |
| Window resized to 600x300 pt, then 1200x700 pt; `stty size` typed | Shell saw 24x112 then 17x74, and 17x74 then 39x149 (rows x cols) |

Build notes: Zig's own HTTPS client failed on this machine (`TlsInitializationFailed`), so `build.sh` downloads Ghostty's dependencies with curl and lets Zig unpack them from local files, the same way Ghostty's `nix/build-support/fetch-zig-cache.sh` works for offline builds.

## Recommended design

1. The core owns every PTY (T-011). One socket per core; sessions addressed by id.
2. The pane (T-012) is a GhosttyKit surface whose command is the attach client with the session id. Close the pane or quit the app: the client ends, the session stays.
3. **Restore the screen with libghostty-vt in the core, not raw replay.** The core feeds every session's output into a libghostty-vt terminal and, on attach, sends a snapshot (the VT formatter output of screen and scrollback) instead of the raw tail. Raw replay is fine for a shell but wrong for full-screen programs (they redraw from state that may have scrolled out) and grows with output. libghostty-vt also gives the core what it needs anyway: the title, the working directory (OSC 7), prompt marks (OSC 133) and "what is on screen" for status and history (T-021, T-051).
4. The core sets `TERM=xterm-ghostty` and points `TERMINFO` at the terminfo Talos ships with Ghostty, and injects shell integration itself, because Ghostty's automatic injection only reaches a shell Ghostty starts.
5. The attach client must not log or keep terminal content (AGENTS.md rule 7).
6. Keep option B in reserve: if the second PTY ever causes a real problem (for example with a protocol that must see Ghostty's PTY directly), a manual-I/O fork removes it without changing the core.

## Windows and Linux

- **Linux:** the same split works (PTYs, Unix sockets). Upstream's embedded API targets macOS and iOS only (`ghostty.h` at `de9e644` defines just `GHOSTTY_PLATFORM_MACOS` and `GHOSTTY_PLATFORM_IOS`); the GTK app is not offered as an embeddable widget. Linux needs either an embeddable Ghostty for GTK (not available upstream) or option C. Decide at M7 (OQ-15).
- **Windows:** the core would own a ConPTY; the relay works over a named pipe. There is no Ghostty GUI for Windows and upstream dropped that roadmap, so the Windows pane is option C (libghostty-vt, which builds for Windows and in 1.1.0 gained win32-input-mode encoding for ConPTY) or another terminal control. This is the OQ-04 fallback, decided at M6.
- The core-owns-the-PTY split and the attach protocol are the same on all three; only the view differs.

## Risks

- Ghostty's embedding API is not versioned like libghostty-vt; GhosttyKit must be pinned to a commit and rebuilt deliberately.
- Building GhosttyKit needs Zig 0.17 and the Metal Toolchain on every build machine and in CI (the `xcode-27` runner has Xcode 27; the Metal Toolchain download must be checked there). Zig's TLS client failed here; the curl-then-unpack route works.
- GhosttyKit is a 144 MB static library (arm64 only, ReleaseFast); the linked spike app is 19 MB. Build it once per pinned commit and cache it.
- Features that depend on Ghostty knowing the child process (for example "is a process running" on close) see only the attach client; Talos's own close prompts must ask the core.
- Screen restore through a snapshot depends on libghostty-vt's snapshot staying faithful for every program; test with full-screen TUIs (the harness CLIs themselves) in T-011.

## Proposed decision text (for the owner)

> **D-0xx (proposed)** The core owns every PTY. A terminal pane is an unmodified Ghostty surface (GhosttyKit, pinned) whose command is Talos's attach client for one session; the client relays input, output and size between the surface and the core. On attach the core restores the screen from its own libghostty-vt state. Windows and Linux keep the same core and protocol; their pane uses libghostty-vt with a native renderer unless an embeddable Ghostty exists by then.
