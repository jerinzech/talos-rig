# T-036 Setup check

- State: todo
- Claimed by: —
- Milestone: M3
- Depends on: T-005, T-010
- Suggested role: executor
- Requirements: R-FUNC-09
- Open questions: none
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

Tell the user which CLIs and local models are ready before anything fails.

## Read first

- docs/research/harness-matrix.md
- docs/ARCHITECTURE.md section 6

## Do

1. Implement the `setup` module: for each known CLI, is it installed, which version, is it signed in, what to do next. For local models: is an endpoint reachable, which models it lists.
2. Checks are read-only and never print or store credentials.
3. Show the result at first run and in Settings ▸ Setup, with Run Again.
4. Spawn explains a missing or signed-out CLI instead of failing.

## Done when

- [ ] Removing a CLI from PATH and signing out of one are both reported correctly.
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
