# T-017 Spawn Agent and New Terminal

- State: todo
- Claimed by: —
- Milestone: M1
- Depends on: T-014, T-016
- Suggested role: executor
- Requirements: R-SESS-01
- Open questions: none
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

Start a harness or a shell in a project from the interface.

## Read first

- design/docs/03-screens-and-flows.md section 13
- docs/research/harness-matrix.md

## Do

1. The Spawn dialog: name, driver, optional first instruction. Until functions exist (T-032) the driver list is the installed supported CLIs.
2. New Terminal starts the user's shell in the project folder.
3. The pane opens at once in the starting state; a failed start is reported with the reason and leaves nothing behind.

## Done when

- [ ] A harness and a shell start from the dialog and from the keyboard.
- [ ] A missing CLI produces the designed message, not a crash.
- [ ] Build, tests and lint pass.
- [ ] The report below is filled in.

## Not in this task

- Functions and providers (T-032).
- Worktrees (T-042).

## Report

_Filled in by the agent that did the task._

- What was done:
- How each requirement was checked:
- Decisions proposed (for the owner):
- Questions added to OPEN-QUESTIONS.md:
- Files changed:
- Reviewer and verdict:
