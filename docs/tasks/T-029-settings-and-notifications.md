# T-029 Settings and notifications

- State: todo
- Claimed by: —
- Milestone: M2
- Depends on: T-019
- Suggested role: executor
- Requirements: R-SHELL-09, R-SEC-01
- Open questions: OQ-02
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

Settings with Appearance, Keyboard, Notifications, Privacy and Updates, as a native settings window.

## Read first

- design/docs/03-screens-and-flows.md section 11
- docs/DECISIONS.md (D-091, D-092)

## Do

1. Appearance follows the system unless changed.
2. Notifications: one switch per kind; permission is asked when the first switch is turned on, with the reason; the denied state explains how to allow it.
3. Privacy text uses the words of D-091. Leave the telemetry line out until OQ-02 closes.
4. Updates: the setting only; the mechanism arrives in T-037.

## Done when

- [ ] Changes apply at once; the permission flow matches the design.
- [ ] Build, tests and lint pass.
- [ ] The report below is filled in.

## Not in this task

- Functions, rules and setup sections (M3).

## Report

_Filled in by the agent that did the task._

- What was done:
- How each requirement was checked:
- Decisions proposed (for the owner):
- Questions added to OPEN-QUESTIONS.md:
- Files changed:
- Reviewer and verdict:
