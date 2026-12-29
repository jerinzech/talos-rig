# T-021 Harness status through hooks

- State: todo
- Claimed by: —
- Milestone: M2
- Depends on: T-005, T-011
- Suggested role: executor
- Requirements: R-SESS-04, R-SESS-05, R-GRAPH-05
- Open questions: OQ-08
- Interface work: no

## Goal

Talos knows what each supported harness is doing, from the CLI's own hooks.

## Read first

- docs/research/harness-matrix.md
- docs/ARCHITECTURE.md sections 3 and 8

## Do

1. Implement the `harness` module with one adapter per first-class CLI named in the matrix.
2. Each adapter: start arguments, how hooks are installed for this session only, mapping of hook events to status (working, waiting, idle), sub-agents, tokens and context where reported.
3. Never change the user's global CLI configuration without asking; prefer per-session settings.
4. A CLI without status hooks is `unknown`, and the interface says so.
5. Tests with recorded hook payloads per CLI.

## Done when

- [ ] Status changes in a real session of each first-class CLI appear in Panel 2 within a second.
- [ ] A sub-agent appears under its parent.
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
