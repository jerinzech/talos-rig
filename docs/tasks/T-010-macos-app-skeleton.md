# T-010 macOS app skeleton

- State: todo
- Claimed by: —
- Milestone: M0
- Depends on: T-006, T-009
- Suggested role: executor
- Requirements: R-PLAT-03, R-PLAT-04, R-PLAT-06, R-SHELL-08
- Open questions: none
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

A native window that connects to the core, uses the shared design tokens and string catalog, and handles the core being absent.

## Read first

- docs/ARCHITECTURE.md sections 4 and 13
- design/prototype/HANDOFF.md sections 4 and 9
- design/docs/03-screens-and-flows.md section 1
- design/README.md

## Do

1. Export the tokens from `design/prototype/css/tokens.css` into a neutral file and generate Swift constants from it with a script. No colour, size or duration is written by hand in the app.
2. Set up the string catalog; no user-facing literal in view code.
3. Create the main window with the minimum and default sizes, restoring size and position.
4. Connect to the core; start it if it is not running; show the connected, connecting and disconnected states from the design, with retry and backoff.
5. Follow system light, dark, increased contrast, text size and reduced motion.

## Done when

- [ ] The app launches against the fixture core and shows its state.
- [ ] Stopping the core shows the error state; starting it recovers without relaunch.
- [ ] Changing each system setting is reflected.
- [ ] Build, tests and lint pass.
- [ ] The report below is filled in.

## Not in this task

- Any panel content.

## Report

_Filled in by the agent that did the task._

- What was done:
- How each requirement was checked:
- Decisions proposed (for the owner):
- Questions added to OPEN-QUESTIONS.md:
- Files changed:
- Reviewer and verdict:
