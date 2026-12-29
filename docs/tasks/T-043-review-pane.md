# T-043 Review pane

- State: todo
- Claimed by: —
- Milestone: M4
- Depends on: T-042
- Suggested role: design
- Requirements: R-REV-01, R-REV-02, R-REV-03
- Open questions: none
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

See what an agent changed, comment on it, and run the tests.

## Read first

- docs/DECISIONS.md (D-080, D-084)
- design/docs/03-screens-and-flows.md sections 5 and 6 for pane conventions

## Do

1. **Design step first:** `design/docs/11-review-pane.md` (layout, file list, diff, selection to comment, test result, every state, keyboard model) and the owner's approval.
2. Build the pane: changed files, read-only diff, virtualized for large changes.
3. Selecting text offers "Send comment to agent"; the agent receives the comment with file and line.
4. The project's test command, run on request, with pass or fail and output.

## Done when

- [ ] Every R-REV requirement passes; the pane works by keyboard only.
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
