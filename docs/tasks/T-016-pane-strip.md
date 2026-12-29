# T-016 Pane strip

- State: todo
- Claimed by: —
- Milestone: M1
- Depends on: T-012, T-013
- Suggested role: executor
- Requirements: R-SESS-03, R-SESS-06, R-SESS-07
- Open questions: none
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

Panes side by side in the centre: open, close, focus, resize, reorder.

## Read first

- design/docs/03-screens-and-flows.md section 5
- design/prototype/HANDOFF.md sections 11 and 12

## Do

1. Open a pane to the right of the focused one; close without ending the session.
2. A splitter per pane; resizing one pane does not resize its neighbours; the strip scrolls inside the centre only.
3. Reorder by dragging the header and by Move Pane Left / Right.
4. The pane map when the strip overflows.
5. Focus pane by number shortcut.

## Done when

- [ ] Six panes open; rails unmoved; reorder and resize by keyboard and pointer give the same result.
- [ ] Layout is restored on relaunch.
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
