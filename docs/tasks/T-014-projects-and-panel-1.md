# T-014 Projects and Panel 1

- State: todo
- Claimed by: —
- Milestone: M1
- Depends on: T-013
- Suggested role: executor
- Requirements: R-SHELL-03, R-PROJ-01, R-SEC-01
- Open questions: none
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

Add a repository as a project and see all projects in Panel 1.

## Read first

- design/docs/03-screens-and-flows.md sections 2 and 12
- docs/ARCHITECTURE.md section 5

## Do

1. Implement the `projects` module: add (folder must be a Git repository and not already a project), list, focus.
2. Add Project uses the system folder picker. Refusals use the wording in the design.
3. Build Panel 1 as specified: groups by state, counts, branch, PTY count, progress, all states.
4. Handle a folder the system will not let Talos read: the permission-denied state with its two recovery actions.

## Done when

- [ ] A Git repository is added; a non-Git folder and a duplicate are refused with the right message.
- [ ] Panel 1 matches the design in every state.
- [ ] Build, tests and lint pass.
- [ ] The report below is filled in.

## Not in this task

- Workspaces grouping (T-055).
- Archive (T-054).

## Report

_Filled in by the agent that did the task._

- What was done:
- How each requirement was checked:
- Decisions proposed (for the owner):
- Questions added to OPEN-QUESTIONS.md:
- Files changed:
- Reviewer and verdict:
