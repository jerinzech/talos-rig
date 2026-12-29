# T-003 Continuous integration

- State: claimed
- Claimed by: Perplexity Computer
- Milestone: M0
- Depends on: T-001
- Suggested role: executor
- Requirements: R-PLAT-01
- Open questions: none
- Interface work: no

## Goal

Every change is built, tested and linted automatically, and the core is proven portable from the first day.

## Read first

- AGENTS.md (Commands)
- docs/ROADMAP.md (What is deliberately late)

## Do

1. Add CI that builds and tests the core on macOS, Windows and Linux, and runs format and lint checks with warnings as errors.
2. Add a job that builds the macOS app.
3. Add the licence-header check from T-002.
4. Add a check that fails on secrets committed by mistake.
5. Document in `AGENTS.md` how to run the same checks locally in one command.

## Done when

- [ ] A deliberately broken test fails CI; a formatting error fails CI.
- [ ] The core builds on all three systems.
- [ ] One local command runs what CI runs.
- [ ] Build, tests and lint pass.
- [ ] The report below is filled in.

## Not in this task

- Release builds and signing (T-037).

## Report

_Filled in by the agent that did the task._

- What was done:
- How each requirement was checked:
- Decisions proposed (for the owner):
- Questions added to OPEN-QUESTIONS.md:
- Files changed:
- Reviewer and verdict:
