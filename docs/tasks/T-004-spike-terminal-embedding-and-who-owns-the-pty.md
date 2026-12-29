# T-004 Spike: terminal embedding and who owns the PTY

- State: claimed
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

- [ ] A runnable proof is in the repository under `spikes/terminal/` with instructions.
- [ ] The report answers OQ-12 with evidence, or states clearly that D-005 and D-008 cannot both hold and why.
- [ ] No production code depends on the spike.
- [ ] Build, tests and lint pass.
- [ ] The report below is filled in.

## Not in this task

- Building the real session layer (T-011) or pane (T-012).

## Report

_Filled in by the agent that did the task._

- What was done:
- How each requirement was checked:
- Decisions proposed (for the owner):
- Questions added to OPEN-QUESTIONS.md:
- Files changed:
- Reviewer and verdict:
