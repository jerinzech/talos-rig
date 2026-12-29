# T-023 Panel 4: Approvals and rig telemetry

- State: todo
- Claimed by: —
- Milestone: M2
- Depends on: T-022, T-013
- Suggested role: executor
- Requirements: R-SHELL-06, R-APPR-01, R-APPR-03
- Open questions: none
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

Approval cards, Approve All, the Recent list and the telemetry table.

## Read first

- design/docs/03-screens-and-flows.md section 8
- design/prototype/HANDOFF.md section 12
- design/prototype/showcase.html (Screen pieces)

## Do

1. Approval cards as designed: one Tab stop for the list, A and D on the focused card, buttons in the Tab order only while the card has focus.
2. Optimistic display with rollback when the core rejects.
3. Approve All with its confirmation; Cancel is the default.
4. Rig telemetry: tokens and context per agent, with text at 75% and 90%.
5. The pending count stays visible on the collapsed panel and rail.
6. "Answer in the terminal" for CLIs without hooks.

## Done when

- [ ] Matches the design in every state; works by keyboard only.
- [ ] Build, tests and lint pass.
- [ ] The report below is filled in.

## Not in this task

- Cost (T-050).

## Report

_Filled in by the agent that did the task._

- What was done:
- How each requirement was checked:
- Decisions proposed (for the owner):
- Questions added to OPEN-QUESTIONS.md:
- Files changed:
- Reviewer and verdict:
