# T-035 Skills

- State: todo
- Claimed by: —
- Milestone: M3
- Depends on: T-032
- Suggested role: executor
- Requirements: R-FUNC-07
- Open questions: none
- Interface work: no

## Goal

Folders of instructions, attached to functions and delivered to each provider in the form it reads.

## Read first

- docs/DECISIONS.md (D-036)
- docs/research/harness-matrix.md (where each CLI reads skills)

## Do

1. Store skills per user and per project.
2. Attach and detach skills on a function in Settings.
3. At session start, make the function's skills available to the CLI in its own skill location for that session, by link or copy, and remove them afterwards. Never overwrite a skill the user already has.
4. For `service` and `local` providers, the skill text is added to the request.

## Done when

- [ ] One skill attached to `executor` is seen by two different CLIs.
- [ ] The user's own skill folders are unchanged after the session.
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
