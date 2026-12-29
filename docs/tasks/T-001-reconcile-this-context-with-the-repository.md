# T-001 Reconcile this context with the repository

- State: claimed
- Claimed by: Perplexity Computer
- Milestone: M0
- Depends on: nothing
- Suggested role: planner
- Requirements: none directly
- Open questions: OQ-07, OQ-14
- Interface work: no

## Goal

These documents were written from a copy of the project, without sight of the real repository. Make them true for the repository you are in before anyone builds on them.

## Read first

- AGENTS.md
- docs/OPEN-QUESTIONS.md (OQ-07, OQ-14)
- docs/ARCHITECTURE.md sections 2 and 3

## Do

1. List what the repository really contains: crates, apps, scripts, CI, documents, licence, existing `AGENTS.md` or other agent files, branch rules.
2. Look for the owner's `rig-local` router and orchestration engine (D-024). If it exists, describe its language, entry points and interfaces in `docs/research/rig-local.md`.
3. Find the real build, test, lint and run commands for the core and the macOS app. Run each one. Replace the Commands section of `AGENTS.md` with what works.
4. Compare the layout in ARCHITECTURE section 2 with reality. Where they differ, change the document, not the repository.
5. If files from this context collide with existing files (for example an existing `AGENTS.md` or `docs/`), merge by hand and list every merge in the report. Never overwrite.
6. Update OQ-07 and OQ-14 with what you found. Do not close them; the owner does.

## Done when

- [ ] `AGENTS.md` Commands are verified by running them.
- [ ] `docs/research/rig-local.md` exists, or the report states that no such code was found.
- [ ] ARCHITECTURE section 2 matches the repository.
- [ ] The report lists every difference found and every file merged.
- [ ] Build, tests and lint pass.
- [ ] The report below is filled in.

## Not in this task

- Writing product code.
- Renaming or moving existing code.

## Report

_Filled in by the agent that did the task._

- What was done:
- How each requirement was checked:
- Decisions proposed (for the owner):
- Questions added to OPEN-QUESTIONS.md:
- Files changed:
- Reviewer and verdict:
