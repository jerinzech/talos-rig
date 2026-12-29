# T-022 Approvals in the core

- State: todo
- Claimed by: —
- Milestone: M2
- Depends on: T-021
- Suggested role: executor
- Requirements: R-APPR-01, R-APPR-02, R-APPR-04
- Open questions: OQ-08
- Interface work: no

## Goal

A permission prompt in a CLI becomes a request in the core, and the user's answer goes back.

## Read first

- docs/ARCHITECTURE.md section 8
- docs/research/harness-matrix.md

## Do

1. Implement the `approvals` module: receive a request from an adapter, publish it, accept one answer, send it to the CLI, record the outcome.
2. Answering in the terminal resolves the request in Talos too.
3. A request whose session ended is closed.
4. No Undo exists for a decision.
5. Tests: both answer paths, a session that dies while waiting, two requests from one agent.

## Done when

- [ ] With each first-class CLI, a real prompt appears as a request and both answer paths work.
- [ ] Build, tests and lint pass.
- [ ] The report below is filled in.

## Not in this task

- Rules (T-038).

## Report

_Filled in by the agent that did the task._

- What was done:
- How each requirement was checked:
- Decisions proposed (for the owner):
- Questions added to OPEN-QUESTIONS.md:
- Files changed:
- Reviewer and verdict:
