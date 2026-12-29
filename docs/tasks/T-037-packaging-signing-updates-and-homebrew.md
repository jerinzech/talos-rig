# T-037 Packaging, signing, updates and Homebrew

- State: todo
- Claimed by: —
- Milestone: M3
- Depends on: T-003
- Suggested role: executor
- Requirements: none directly
- Open questions: OQ-19
- Interface work: no

## Goal

A signed build people can install by download or Homebrew, and that updates itself.

## Read first

- docs/DECISIONS.md (D-004)
- docs/OPEN-QUESTIONS.md (OQ-19)

## Do

1. Propose the update mechanism and where the Homebrew cask lives; record the owner's choice.
2. Release build: the app with the core inside it, signed and notarized.
3. Installing and updating the background core without losing running sessions; if that is impossible, ask before restarting it and say what will stop.
4. The updater, with the setting from T-029; update checks send nothing but the version and platform.
5. A release checklist in `docs/RELEASING.md`.
6. Signing identities and tokens come from CI secrets and are never written to the repository.

## Done when

- [ ] A clean machine installs by download and by Homebrew.
- [ ] An older build updates to a newer one.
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
