# T-039 Stop everything

- State: todo
- Claimed by: —
- Milestone: M3
- Depends on: T-021
- Suggested role: executor
- Requirements: R-APPR-07
- Open questions: none
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

One action that interrupts every agent in a project, or in all projects.

## Read first

- docs/DECISIONS.md (D-073)

## Do

1. A command in the menu, the palette and the router, for the focused project and for all projects.
2. A confirmation that lists the agents; Cancel is the default.
3. Send each harness its interrupt; report which acknowledged and which did not.
4. Agents stay and can be continued.

## Done when

- [ ] Five agents are interrupted and can continue.
- [ ] An agent that ignores the interrupt is reported, not hidden.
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
