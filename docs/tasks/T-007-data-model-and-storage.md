# T-007 Data model and storage

- State: todo
- Claimed by: —
- Milestone: M0
- Depends on: T-006
- Suggested role: executor
- Requirements: R-PROJ-03, R-SESS-06
- Open questions: OQ-05
- Interface work: no

## Goal

The records in ARCHITECTURE section 5 exist, persist and can change shape safely.

## Read first

- docs/ARCHITECTURE.md section 5
- docs/DECISIONS.md (D-010, D-021, D-034)

## Do

1. Implement the `store` module with migrations from the first version.
2. Implement Workspace, Project, Session, Provider, Function, FunctionBinding, Skill, ApprovalRequest, ApprovalRule, KanbanTask, Brief, EventBusItem, UsageRecord, Budget and MuxLayoutState as typed records.
3. A default workspace exists; every project has a `workspaceId`.
4. Keys are never stored here; a provider holds only a reference into the credential store.
5. Expose create, read, update and list through the interface for projects and layout only; the rest arrives with its feature.
6. Tests: round trip of every record, a migration, a corrupted file handled with a clear error and no data loss.

## Done when

- [ ] All records round-trip.
- [ ] A migration test passes.
- [ ] No secret can be written to the store (a test tries).
- [ ] Build, tests and lint pass.
- [ ] The report below is filled in.

## Not in this task

- History storage (T-051).

## Report

_Filled in by the agent that did the task._

- What was done:
- How each requirement was checked:
- Decisions proposed (for the owner):
- Questions added to OPEN-QUESTIONS.md:
- Files changed:
- Reviewer and verdict:
