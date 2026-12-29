# T-024 The revised graph

- State: todo
- Claimed by: —
- Milestone: M2
- Depends on: T-021, T-016
- Suggested role: design
- Requirements: R-GRAPH-01, R-GRAPH-02, R-GRAPH-03, R-GRAPH-04, R-GRAPH-05, R-GRAPH-06, R-GRAPH-07, R-GRAPH-08
- Open questions: OQ-06, OQ-05
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

The graph as the owner now wants it: a vertical tree, projects sized by state, zoom into an agent's activity, refined interaction and stronger accessibility. This task starts with a design step that the owner approves.

## Read first

- docs/DECISIONS.md (D-102, D-103)
- docs/OPEN-QUESTIONS.md (OQ-06, OQ-05)
- design/docs/03-screens-and-flows.md section 4
- design/README.md

## Do

1. **Step 1, design. Stop after it.** Ask the owner for the remaining graph corrections (functionality, interaction, animation, accessibility). Then write `design/docs/09-graph-revision.md`: layout rules for the tree, the three project sizes, what zoom shows, every state, keyboard model, screen-reader names, motion with its reduced-motion form, and how it resizes. Update the prototype's graph so the design can be tried. Get the owner's approval in writing.
2. **Step 2, build.** Implement the approved design natively.
3. Activity for the zoom view comes from hook events (T-021); a CLI without hooks shows output only.
4. The scope card with All, Workspace and Project.
5. Keep everything reachable from the keyboard; test with VoiceOver.

## Done when

- [ ] The owner approved the design document.
- [ ] Every R-GRAPH requirement passes.
- [ ] The prototype and `design/README.md` no longer mark the graph as superseded.
- [ ] Build, tests and lint pass.
- [ ] The report below is filled in.

## Not in this task

- Linking an action to history (T-051).

## Report

_Filled in by the agent that did the task._

- What was done:
- How each requirement was checked:
- Decisions proposed (for the owner):
- Questions added to OPEN-QUESTIONS.md:
- Files changed:
- Reviewer and verdict:
