# T-026 Dispatch from a card

- State: todo
- Claimed by: —
- Milestone: M2
- Depends on: T-025, T-017
- Suggested role: executor
- Requirements: R-BOARD-03
- Open questions: none
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

Start an agent from a card and keep the two linked.

## Read first

- design/docs/03-screens-and-flows.md sections 6 and 13

## Do

1. Dispatch opens Spawn prefilled from the card; the card's title and description become the first instruction.
2. On success the card moves to Building and links to the agent; the agent's node and pane link back.
3. On a failed start the card returns to its column and a message says why. This is not an undo step.

## Done when

- [ ] Dispatch, the links both ways and the failure path all verified.
- [ ] Build, tests and lint pass.
- [ ] The report below is filled in.

## Not in this task

- Choosing a function from the tag (T-040).

## Report

_Filled in by the agent that did the task._

- What was done:
- How each requirement was checked:
- Decisions proposed (for the owner):
- Questions added to OPEN-QUESTIONS.md:
- Files changed:
- Reviewer and verdict:
