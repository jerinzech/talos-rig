# T-033 Function tools for agents

- State: todo
- Claimed by: —
- Milestone: M3
- Depends on: T-032
- Suggested role: executor
- Requirements: R-FUNC-08
- Open questions: OQ-11
- Interface work: no

## Goal

An agent can call a Talos function as a tool.

## Read first

- docs/ARCHITECTURE.md sections 6 and 15
- docs/research/harness-matrix.md
- docs/OPEN-QUESTIONS.md (OQ-11)

## Do

1. Implement the `tools` module: a local tool server that exposes functions bound to `service` or `local` providers.
2. Register it with each first-class CLI at session start, per session, as the matrix says is possible.
3. It exposes functions only. It cannot read keys, change settings, create rules or answer approvals.
4. Every call is an event and a usage record.

## Done when

- [ ] An agent in each first-class CLI calls a test function and receives the result.
- [ ] A test proves the server cannot reach approvals, rules or secrets.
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
