# T-009 Performance data set and mock mode

- State: todo
- Claimed by: —
- Milestone: M0
- Depends on: T-007
- Suggested role: executor
- Requirements: R-PERF-01
- Open questions: none
- Interface work: no

## Goal

A repeatable data set and a way to run the app against it, so interface work can start before real sessions exist and performance can be measured throughout.

## Read first

- design/prototype/js/mock-data.js
- docs/REQUIREMENTS.md section 14

## Do

1. Create a fixture that loads 24 projects, 60 sessions, 20,000 events and 120 cards into the core, using the same shapes as the prototype's mock data.
2. Add a core start option that serves this data and scripted events instead of real sessions.
3. Add fake harness scripts under `fixtures/` that behave like a CLI for tests: print output, ask for permission, exit with a code.

## Done when

- [ ] The app (or the CLI client) can run against the fixture with one command, documented in `AGENTS.md`.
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
