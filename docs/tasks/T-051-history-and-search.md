# T-051 History and search

- State: todo
- Claimed by: —
- Milestone: M5
- Depends on: T-011, T-034
- Suggested role: executor
- Requirements: R-HIST-01, R-HIST-02, R-GRAPH-04
- Open questions: OQ-17
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

Keep and search what sessions showed, on this machine.

## Read first

- docs/ARCHITECTURE.md section 12
- docs/DECISIONS.md (D-090)
- docs/OPEN-QUESTIONS.md (OQ-17)

## Do

1. **Design step first:** the history pane, search, the per-project switch, the wording; owner's approval.
2. Implement the `history` module as a store separate from logs and from the main database; 30-day expiry; off per project, with an offer to delete what exists.
3. Search across ended sessions; open a result at its place.
4. Link an action in the graph's zoom view to its place in history.

## Done when

- [ ] Search finds text from an ended session; turning history off stops writing.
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
