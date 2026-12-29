# T-053 Conflict warnings

- State: todo
- Claimed by: —
- Milestone: M5
- Depends on: T-045
- Suggested role: executor
- Requirements: R-GIT-04
- Open questions: OQ-03
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

Catch two agents changing the same file before it becomes a merge problem.

## Read first

- docs/DECISIONS.md (D-083)
- docs/OPEN-QUESTIONS.md (OQ-03)

## Do

1. Read OQ-03. If it is still open, build the default and keep the rule in one place.
2. Compare the changed-file sets of agents in a project; on overlap, warn in the Event Bus and on both nodes.
3. Hold the second merge until the first is merged or abandoned; say why, and let the user override.

## Done when

- [ ] Two agents touching one file are warned and the second merge is held.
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
