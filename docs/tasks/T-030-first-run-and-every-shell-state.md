# T-030 First run and every shell state

- State: todo
- Claimed by: —
- Milestone: M2
- Depends on: T-014, T-020, T-023, T-024, T-027
- Suggested role: executor
- Requirements: R-SHELL-08
- Open questions: none
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

A first launch that leads to a working agent, and a designed presentation for every state of every screen built so far.

## Read first

- design/docs/03-screens-and-flows.md sections 0, 1 and 12

## Do

1. First run in place: no wizard; one call to action per region.
2. Add a debug menu that forces each state (first run, empty, loading, partial, error, offline, permission denied) so they can be reviewed.
3. Walk every screen in every state against the specification's tables and fix differences.
4. Crash recovery message and offline queue as designed.

## Done when

- [ ] A table in the report lists screen × state with pass or the fix made.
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
