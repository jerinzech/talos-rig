# T-004 Spike: terminal embedding and who owns the PTY

- State: review
- Claimed by: Perplexity Computer
- Milestone: M0
- Depends on: T-001
- Suggested role: planner
- Requirements: R-PLAT-02, R-SESS-01
- Open questions: OQ-12, OQ-04
- Interface work: no

## Goal

Find out, with running code, how a Ghostty terminal view inside the macOS app can show a process whose PTY is owned by the core, so sessions survive the app quitting (D-005, D-008). This can change the architecture.

## Read first

- docs/ARCHITECTURE.md sections 1 and 16
- docs/OPEN-QUESTIONS.md (OQ-12, OQ-04)
- Ghostty's own documentation and source for libghostty

## Do

1. Read what libghostty offers for embedding today. Cite the exact documents and versions you relied on.
2. Build the smallest proof: a background process starts a shell in a PTY; a SwiftUI window shows it in a Ghostty view; quit the window; reopen; the same shell is there with its output.
3. If the view must own the PTY, find the best alternative that still keeps D-008 (for example the core relays bytes to a view that is fed a stream), and prove that instead.
4. Measure input latency and resize behaviour in the proof.
5. Write `docs/research/terminal-embedding.md`: what works, what does not, the recommended design, what it means for Windows and Linux, and the risks.
6. Propose the decision text for the owner.

## Done when

- [x] A runnable proof is in the repository under `spikes/terminal/` with instructions.
- [x] The report answers OQ-12 with evidence, or states clearly that D-005 and D-008 cannot both hold and why.
- [x] No production code depends on the spike.
- [x] Build, tests and lint pass.
- [x] The report below is filled in.

## Not in this task

- Building the real session layer (T-011) or pane (T-012).

## Report

- What was done:
  1. Read libghostty-vt 1.1.0 docs and release notes, Mitchell Hashimoto's libghostty posts, the Ghostty 1.4.0 release notes, and Ghostty's source at `de9e644` (`include/ghostty.h`, `src/termio/`, `src/apprt/embedded.zig`). Finding: an upstream Ghostty surface always starts its own command in its own PTY; manual I/O exists only in forks.
  2. Built the proof in `spikes/terminal/` (own workspace): a core that owns the PTY and outlives clients, an attach client that a Ghostty surface runs, a bench, and a script for the real Ghostty app.
  3. Step 3 (the view owns the PTY, find the alternative that keeps D-008): the alternative is the attach client relaying bytes; proved.
  4. Measured latency and resize (table in the research document).
  5. Wrote `docs/research/terminal-embedding.md` with options, results, recommended design, Windows and Linux, risks, and proposed decision text.
- How each requirement was checked:
  - Runnable proof with instructions: `spikes/terminal/README.md`; `cargo run --release --bin talos-spike-bench` passes reattach, resize and latency (three runs); `run-in-ghostty.sh` tested with Ghostty 1.4.0 (same shell pid kept across quitting one Ghostty instance and opening another; window size reached the shell).
  - OQ-12 answered with evidence: research document and OQ-12 entry.
  - No production code depends on the spike: separate Cargo workspace, not a member of the root workspace; nothing outside `spikes/` refers to it.
  - `scripts/check.sh` passes; spike passes `cargo fmt --check` and `cargo clippy --all-targets -- -D warnings`.
- **Not done, needs the owner:** the Ghostty surface inside Talos's own SwiftUI window. Building GhosttyKit needs Zig 0.17.0 (fine in `target/tools/`) and Xcode's Metal Toolchain (`xcodebuild -downloadComponent MetalToolchain`), which changes the Xcode install. Ghostty's macOS app uses the same `ghostty.h` path, so the result is expected to be the same; T-012 needs the toolchain either way. Keystrokes and screenshots could not be automated (no accessibility or screen-recording permission in this session); the in-Ghostty check used the shell's own log.
- Decisions proposed (for the owner): the decision text at the end of the research document (core owns every PTY; pane is an unmodified, pinned Ghostty surface running the attach client; screen restore from libghostty-vt in the core).
- Questions added to OPEN-QUESTIONS.md: none new; OQ-12 updated.
- Dependencies (spike only): `libc` (MIT/Apache-2.0), `signal-hook` (MIT/Apache-2.0).
- Files changed: spikes/terminal/**, docs/research/terminal-embedding.md, docs/OPEN-QUESTIONS.md, this file, docs/tasks/README.md.
- Reviewer and verdict: pending.
