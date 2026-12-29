# T-047 Lean rig

- State: todo
- Claimed by: —
- Milestone: M4
- Depends on: T-032
- Suggested role: executor
- Requirements: R-LEAN-01, R-LEAN-02, R-LEAN-03, R-LEAN-04, R-LEAN-05
- Open questions: OQ-09
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

Talos measures its own token use, keeps it small, and uses local models for housekeeping.

## Read first

- docs/ARCHITECTURE.md section 10
- docs/DECISIONS.md (D-060 to D-064)

## Do

1. Implement the overhead meter in `usage` and show it in rig telemetry with the 5% warning.
2. The `local` provider kind: a local endpoint the user already runs. On macOS, also the system's on-device model if the owner confirms it after a trial.
3. Route housekeeping to the local provider; skip it when there is none, unless the user allowed cloud housekeeping.
4. Write the scripted session that uses only code paths and assert the meter stays at zero.
5. No model download.

## Done when

- [ ] All R-LEAN requirements pass.
- [ ] The scripted session's overhead is reported in CI.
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
