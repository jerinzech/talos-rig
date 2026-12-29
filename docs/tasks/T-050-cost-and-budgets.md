# T-050 Cost and budgets

- State: todo
- Claimed by: —
- Milestone: M5
- Depends on: T-047
- Suggested role: executor
- Requirements: R-COST-01, R-COST-02, R-FUNC-05
- Open questions: none
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

Show what work costs and warn before a limit.

## Read first

- docs/DECISIONS.md (D-093, D-094)

## Do

1. **Design step first:** cost in rig telemetry, the budget setting, the 80% and 100% messages; owner's approval.
2. Collect cost from CLIs and providers that report it; otherwise "no price".
3. Budgets per project; warn at 80%, ask at 100%; the budget trigger for fallback asks first.

## Done when

- [ ] Verified with a priced and an unpriced provider; agents are never stopped without asking.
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
