# T-018 Logging that cannot leak

- State: todo
- Claimed by: —
- Milestone: M1
- Depends on: T-006
- Suggested role: executor
- Requirements: R-PRIV-01
- Open questions: OQ-17
- Interface work: no

## Goal

Logs that help debugging and cannot contain what the user typed or what the terminal showed.

## Read first

- docs/ARCHITECTURE.md sections 12 and 15
- docs/OPEN-QUESTIONS.md (OQ-17)

## Do

1. Build the logging layer so that it accepts typed fields only (identifiers, counts, states, error codes).
2. Log files rotate, live in the platform's log folder, and can be revealed from Settings.
3. Add the automated test: run a scripted session with marker strings in prompts, commands, output and a fake key; search every log for the markers.

## Done when

- [ ] The leak test passes and runs in CI.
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
