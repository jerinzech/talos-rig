# T-008 Event bus

- State: todo
- Claimed by: —
- Milestone: M0
- Depends on: T-007
- Suggested role: executor
- Requirements: R-SHELL-05
- Open questions: none
- Interface work: no

## Goal

One typed stream of events that every module publishes to and every app reads from.

## Read first

- docs/ARCHITECTURE.md sections 3 to 5

## Do

1. Define event kinds as a closed, versioned set (session, approval, board, router, function, git, system).
2. Publish, subscribe with a filter, and backfill the most recent events for a new subscriber.
3. Persist events with a size limit and oldest-first removal.
4. Events carry identifiers and short human text; never terminal content, commands in full beyond what the approval design shows, or keys.
5. Tests: ordering, backfill, a slow subscriber does not block publishers, 20,000 events stay fast.

## Done when

- [ ] A subscriber that connects late receives the backfill and then live events in order.
- [ ] The load test passes.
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
