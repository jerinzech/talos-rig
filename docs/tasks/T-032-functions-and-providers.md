# T-032 Functions and providers

- State: todo
- Claimed by: —
- Milestone: M3
- Depends on: T-007, T-005
- Suggested role: executor
- Requirements: R-FUNC-01, R-FUNC-02, R-FUNC-03, R-FUNC-06
- Open questions: OQ-08
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

Functions with ordered providers, set per project or for all projects, with computed defaults.

## Read first

- docs/ARCHITECTURE.md section 6
- docs/DECISIONS.md (D-030 to D-040)
- docs/research/harness-matrix.md

## Do

1. **Design step first:** write `design/docs/10-functions-settings.md` (the Settings section, the provider editor, the "not set up" state, the function on Spawn) and get the owner's approval.
2. Implement the `functions` module: the built-in catalog of nine functions with their capability needs; provider descriptions as data files; bindings with the three layers.
3. Compute proposed defaults from the setup check (T-036) and let the user confirm.
4. Spawn and Dispatch choose a function; the session records function and provider.
5. A function without a usable provider shows "not set up" everywhere and offers setup.

## Done when

- [ ] A user-defined function with two providers can be created and used.
- [ ] A project override wins and can be removed.
- [ ] `imageengine` ships unbound and says so.
- [ ] Build, tests and lint pass.
- [ ] The report below is filled in.

## Not in this task

- Fallback (T-040).
- Tools for agents (T-033).

## Report

_Filled in by the agent that did the task._

- What was done:
- How each requirement was checked:
- Decisions proposed (for the owner):
- Questions added to OPEN-QUESTIONS.md:
- Files changed:
- Reviewer and verdict:
