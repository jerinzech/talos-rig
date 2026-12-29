# T-044 Routing plain text with a model

- State: todo
- Claimed by: —
- Milestone: M4
- Depends on: T-027, T-047
- Suggested role: executor
- Requirements: R-ROUT-04
- Open questions: OQ-07
- Interface work: no

## Goal

Text without `@project` reaches the right project.

## Read first

- docs/ARCHITECTURE.md section 7
- docs/research/rig-local.md
- docs/DECISIONS.md (D-023, D-062)

## Do

1. If the owner's `rig-local` engine exists, integrate it rather than writing a second router.
2. Order: the user's router provider (local by default); none configured means the focused project.
3. Show the chosen project and let the user correct it before or as the text is sent.
4. Measure accuracy on a written set of at least 50 example prompts across 5 projects, with the local model the owner uses; report it. Do not ship below the bar the owner sets.
5. Every call is counted as Talos overhead.

## Done when

- [ ] Verified with and without a model.
- [ ] The accuracy report exists.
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
