# T-038 Approval rules

- State: todo
- Claimed by: —
- Milestone: M3
- Depends on: T-022, T-023
- Suggested role: executor
- Requirements: R-APPR-05, R-APPR-06, R-SEC-02
- Open questions: OQ-18
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

"Always allow in this project", with a list that can never be auto-approved.

## Read first

- docs/ARCHITECTURE.md section 8
- docs/DECISIONS.md (D-071, D-072)
- docs/OPEN-QUESTIONS.md (OQ-18)

## Do

1. **Design step first:** the card action, the pattern editor, the Settings list, the wording for "approved by rule" and for a never-auto command; owner's approval.
2. A rule is a command pattern for one project. The user sees and can edit the pattern before saving.
3. Evaluation order: never-auto list, then rules, then ask.
4. The never-auto list is data; start from OQ-18.
5. A request approved by rule is recorded in the Event Bus and in Recent.
6. Rules can be created only by the user in the app.

## Done when

- [ ] A matching request is approved without a card and recorded.
- [ ] A listed command always asks, and the card says why.
- [ ] A test proves no hook or tool call can add a rule.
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
