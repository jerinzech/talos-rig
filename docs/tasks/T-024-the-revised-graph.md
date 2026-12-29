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
- design/docs/09-graph-revision.md (the design; section 16 is written for this task)
- design/prototype/HANDOFF.md section 13
- design/README.md

## Do

1. **Step 1, design. Already drafted; do not redo it.** `design/docs/09-graph-revision.md` (graph revision 2) exists and the prototype implements it. Check OQ-06: if the owner has not approved it, ask for the verdict and for any remaining corrections (functionality, interaction, animation, accessibility), apply them to the document and the prototype, and stop until approved.
2. **Step 2, build.** Implement the approved design natively.
3. Activity for the zoom view comes from hook events (T-021); a CLI without hooks shows output only.
4. The scope card with All, Workspace and Project.
5. Keep everything reachable from the keyboard; test with VoiceOver.

## Done when

- [ ] The owner approved the design document.
- [ ] Every R-GRAPH requirement passes.
- [ ] `design/README.md` and OQ-06 no longer say the graph is waiting for approval.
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
