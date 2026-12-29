# T-020 Panel 3: Event Bus

- State: todo
- Claimed by: —
- Milestone: M2
- Depends on: T-013, T-008
- Suggested role: executor
- Requirements: R-SHELL-05
- Open questions: none
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

The event list with filter, Current and All, and smooth behaviour under load.

## Read first

- design/docs/03-screens-and-flows.md section 7
- design/prototype/HANDOFF.md section 12

## Do

1. A virtualized list with fixed-height rows; one Tab stop; arrow keys move the selection.
2. Text filter; Current / All.
3. The list keeps its place when scrolled away from the newest event; a button returns to the top and says how many are new.
4. Enter opens the agent's pane; the context menu has Open Agent Pane, Copy Message, Copy Link to Agent.
5. All states from the design.

## Done when

- [ ] 20,000 events scroll smoothly; a burst of 200 is drawn once.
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
