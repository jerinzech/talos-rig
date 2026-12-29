# T-031 Accessibility and performance pass

- State: todo
- Claimed by: —
- Milestone: M2
- Depends on: T-030
- Suggested role: auditor
- Requirements: R-A11Y-01, R-A11Y-02, R-A11Y-03, R-A11Y-04, R-A11Y-05, R-PERF-02
- Open questions: none
- Interface work: no

## Goal

Prove M1 and M2 meet the accessibility and performance requirements, and fix what does not.

## Read first

- docs/REQUIREMENTS.md section 14
- docs/REVIEW.md
- design/docs/06-self-review.md

## Do

1. Keyboard-only walkthrough of every screen.
2. VoiceOver walkthrough of every screen; record what is announced for each collection and each state change.
3. Contrast in light, dark and increased contrast; greyscale check.
4. Larger text and the pseudo-locale.
5. Frame rate while scrolling, resizing and moving in the graph with the fixture loaded.
6. File a task for anything too large to fix here.

## Done when

- [ ] `docs/research/a11y-perf-m2.md` records every check with its result.
- [ ] No open failure against R-A11Y or R-PERF, or each one has a task.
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
