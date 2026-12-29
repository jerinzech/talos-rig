# T-045 Merge, pull request and cleanup

- State: todo
- Claimed by: —
- Milestone: M4
- Depends on: T-043
- Suggested role: executor
- Requirements: R-GIT-02, R-GIT-03
- Open questions: none
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

Land accepted work and tidy up.

## Read first

- docs/ARCHITECTURE.md section 11
- docs/DECISIONS.md (D-082)

## Do

1. Local merge into the project's branch; conflicts are reported, not resolved silently.
2. Pull request through `gh`; a missing or signed-out `gh` is explained.
3. After merge, offer to remove the worktree and branch; confirm first.
4. The card moves to Completed when its agent's work lands.

## Done when

- [ ] Both ways of landing work; nothing is deleted without confirmation.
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
