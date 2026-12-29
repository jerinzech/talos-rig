# T-012 Terminal pane on macOS

- State: todo
- Claimed by: —
- Milestone: M1
- Depends on: T-010, T-011
- Suggested role: executor
- Requirements: R-SESS-01, R-SESS-02
- Open questions: OQ-12
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

A pane that shows a session in a real Ghostty terminal, with the Talos header above it.

## Read first

- docs/research/terminal-embedding.md
- design/docs/03-screens-and-flows.md section 5
- design/prototype/HANDOFF.md section 9

## Do

1. Embed the terminal view as accepted in T-004.
2. Build the pane header: name, status, driver, size in columns × rows, close. Nothing is drawn over terminal content.
3. Keyboard focus moves into and out of the terminal predictably; Talos shortcuts that must work while a terminal has focus are listed and tested.
4. Show the starting, exited (with code and Restart) and stale states from the design.

## Done when

- [ ] Claude Code, Codex CLI and a shell each run in a pane, accept input and resize.
- [ ] The size text matches the terminal's real size while dragging.
- [ ] Build, tests and lint pass.
- [ ] The report below is filled in.

## Report

_Filled in by the agent that did the task._

- What was done:
- How each requirement was checked:
- Decisions proposed (for the owner):
- Questions added to OPEN-QUESTIONS.md:
- Files changed:
- Reviewer and verdict:
