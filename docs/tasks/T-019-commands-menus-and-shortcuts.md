# T-019 Commands, menus and shortcuts

- State: todo
- Claimed by: —
- Milestone: M1
- Depends on: T-013
- Suggested role: executor
- Requirements: R-A11Y-02
- Open questions: none
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

One registry of commands that feeds the menu bar, context menus, shortcuts and (later) the palette.

## Read first

- design/prototype/HANDOFF.md section 11
- design/docs/03-screens-and-flows.md sections 1 and 10

## Do

1. A command has an identifier, a title, an optional shortcut, an enabled condition and an action.
2. Build the macOS menu bar from the registry, following platform conventions.
3. Undo and redo for layout changes, as designed.
4. The shortcut list in Settings is generated from the registry.

## Done when

- [ ] Every menu item and shortcut comes from the registry.
- [ ] Disabled commands are disabled everywhere at once.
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
