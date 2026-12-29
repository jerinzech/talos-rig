# T-025 Board

- State: todo
- Claimed by: —
- Milestone: M2
- Depends on: T-016, T-007
- Suggested role: executor
- Requirements: R-BOARD-01, R-BOARD-02, R-BOARD-05
- Open questions: none
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

The four-column board as a pane.

## Read first

- design/docs/03-screens-and-flows.md section 6
- design/prototype/HANDOFF.md section 12
- design/prototype/showcase.html (Screen pieces)

## Do

1. Implement the `board` module and the pane.
2. Create, edit, move, delete with Undo; pointer and keyboard give the same result and the same undo step.
3. The narrow stacked layout below the designed width.
4. Read-only when the core is disconnected.
5. Loaded when first shown, not at launch.

## Done when

- [ ] Matches the design in every state; 120 cards stay smooth.
- [ ] Build, tests and lint pass.
- [ ] The report below is filled in.

## Not in this task

- Dispatch (T-026).

## Report

_Filled in by the agent that did the task._

- What was done:
- How each requirement was checked:
- Decisions proposed (for the owner):
- Questions added to OPEN-QUESTIONS.md:
- Files changed:
- Reviewer and verdict:
