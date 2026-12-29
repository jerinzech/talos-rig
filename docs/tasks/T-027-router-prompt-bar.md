# T-027 Router prompt bar

- State: todo
- Claimed by: —
- Milestone: M2
- Depends on: T-016, T-025
- Suggested role: executor
- Requirements: R-ROUT-01, R-ROUT-02, R-ROUT-03, R-ROUT-05
- Open questions: OQ-07, OQ-13
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

The prompt bar with `@project`, `/commands` and `!commands`, routed by code.

## Read first

- design/docs/03-screens-and-flows.md section 9
- docs/ARCHITECTURE.md section 7
- docs/research/rig-local.md if it exists

## Do

1. Implement parsing and the command set in the `router` module.
2. Suggestions for projects and commands; Enter completes a suggestion and the next Enter sends.
3. `!command` shows its target and runs in a new terminal pane.
4. Plain text goes to the focused project's orchestrator session. If the project has none, say so and offer to spawn one.
5. History of sent text; the offline queue.
6. No model call anywhere in this task.

## Done when

- [ ] Every command works; refusals keep the text; the overhead meter (once it exists) stays at zero for these routes.
- [ ] Build, tests and lint pass.
- [ ] The report below is filled in.

## Not in this task

- Routing plain text by a model (T-044).

## Report

_Filled in by the agent that did the task._

- What was done:
- How each requirement was checked:
- Decisions proposed (for the owner):
- Questions added to OPEN-QUESTIONS.md:
- Files changed:
- Reviewer and verdict:
