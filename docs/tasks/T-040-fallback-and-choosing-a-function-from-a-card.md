# T-040 Fallback and choosing a function from a card

- State: todo
- Claimed by: —
- Milestone: M3
- Depends on: T-032, T-026
- Suggested role: executor
- Requirements: R-FUNC-05, R-BOARD-04
- Open questions: OQ-10
- Interface work: no

## Goal

When a provider fails, the next one takes over; and a card's tag chooses its function.

## Read first

- docs/ARCHITECTURE.md section 6
- docs/DECISIONS.md (D-032, D-039, D-060)

## Do

1. Detect error, rate limit and timeout per provider kind.
2. Switch to the next provider; never run two at once; record an event and mark the node.
3. Until briefs exist (T-046), the next provider receives the card and the first instruction.
4. Dispatch preselects the function from the card's tag; the user can change it.
5. The budget trigger arrives with T-050; the quality trigger stays off (OQ-10).

## Done when

- [ ] Forced failures of each kind switch correctly.
- [ ] A "Security" card preselects `security`.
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
