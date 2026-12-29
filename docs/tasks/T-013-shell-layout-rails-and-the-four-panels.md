# T-013 Shell layout: rails and the four panels

- State: todo
- Claimed by: —
- Milestone: M1
- Depends on: T-010
- Suggested role: executor
- Requirements: R-SHELL-01, R-SHELL-02, R-SESS-06
- Open questions: none
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

The fixed frame: two rails, four panels, collapse and expand, saved layout.

## Read first

- design/docs/03-screens-and-flows.md section 1
- design/prototype/HANDOFF.md section 11

## Do

1. Build the left and right rails with two panels each and the centre stage between them.
2. Collapse a panel to its header and a rail to its bar, by pointer and keyboard; automatic rail collapse at narrow widths as in the design.
3. Splitters with keyboard support.
4. Save and restore the layout through the core.

## Done when

- [ ] With the fixture loaded, panels never move when the centre changes.
- [ ] Collapse completes under 100 ms on the reference machine.
- [ ] Relaunch restores the layout.
- [ ] Build, tests and lint pass.
- [ ] The report below is filled in.

## Not in this task

- Panel contents.

## Report

_Filled in by the agent that did the task._

- What was done:
- How each requirement was checked:
- Decisions proposed (for the owner):
- Questions added to OPEN-QUESTIONS.md:
- Files changed:
- Reviewer and verdict:
