# T-042 A worktree for every agent

- State: todo
- Claimed by: —
- Milestone: M4
- Depends on: T-017
- Suggested role: executor
- Requirements: R-GIT-01
- Open questions: none
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

Each spawned agent works in its own Git worktree and branch.

## Read first

- docs/ARCHITECTURE.md section 11
- docs/DECISIONS.md (D-081)

## Do

1. Implement the `git` module's worktree part using the user's `git`.
2. Names are made safe; a collision adds a number; nothing tracked in the project is modified.
3. Spawn shows where the agent will work and lets the user pick an existing worktree.
4. Track the files each agent's branch has changed.

## Done when

- [ ] Spawn creates `wt/<name>` on `talos/<name>`.
- [ ] The project's tracked files are untouched.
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
