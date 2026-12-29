# T-046 Context orchestration

- State: todo
- Claimed by: —
- Milestone: M4
- Depends on: T-040, T-042
- Suggested role: executor
- Requirements: R-CTX-01, R-CTX-02, R-CTX-03, R-CTX-04, R-CTX-05
- Open questions: none
- Interface work: yes (the interface checklist in docs/REVIEW.md applies)

## Goal

Briefs between agents, a project memory, and a way to see what an agent was given.

## Read first

- docs/ARCHITECTURE.md section 9
- docs/DECISIONS.md (D-050 to D-054)

## Do

1. **Design step first:** the brief view and editor, where project memory is shown; owner's approval.
2. Implement the `context` module: the brief with its five sections, created on dispatch, handover and fallback.
3. Ask the outgoing agent for the summary; otherwise use `summarizer`; with neither, send the card and the file list and say the summary is missing.
4. Project memory in the repository; given to every new agent of the project.
5. "What this agent was given" on each node and pane.

## Done when

- [ ] A forced mid-task fallback hands over with a brief and no transcript.
- [ ] The user can edit a brief before it is sent.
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
