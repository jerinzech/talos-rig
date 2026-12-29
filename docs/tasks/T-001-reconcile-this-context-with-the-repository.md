# T-001 Reconcile this context with the repository

- State: done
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

- [x] `AGENTS.md` Commands are verified by running them.
- [x] `docs/research/rig-local.md` exists, or the report states that no such code was found.
- [x] ARCHITECTURE section 2 matches the repository.
- [x] The report lists every difference found and every file merged.
- [x] Build, tests and lint pass.
- [x] The report below is filled in.

## Not in this task

- Writing product code.
- Renaming or moving existing code.

## Report

- What was done:
  - Listed the repository (ARCHITECTURE section 2): Cargo workspace with the `talos-rig-core` stub, the default `apps/TalosMac` SwiftUI template (Xcode 27 `project.xcproj`, scheme `TalosMac`), an empty `fixtures/workspace`, `.gitignore`. No README, licence, CI, scripts, other agent files, branch protection or rulesets. Remote: `jerinzech/talos-rig`, public, default branch `master`.
  - The owner renamed the repository from `talos` to `talos-rig` during this task; the remote and local folder (`~/Developer/talos-rig`) were updated. No file referred to the old name.
  - `rig-local` (D-024): **no such code found**, in this repository or in `~/Developer/talos copy` (which holds an older copy of the same stub plus design material). So `docs/research/rig-local.md` was not written.
  - Ran every command and replaced the Commands section of AGENTS.md.
  - Updated OQ-07 and OQ-14 with findings; left both open.
- Differences found:
  1. `AGENTS.md`, `docs/`, `design/` and `apps/TalosMac` sources were on disk but untracked; committed as found in a separate first commit.
  2. `.DS_Store` files (`/.DS_Store`, `fixtures/.DS_Store`) are tracked although `.gitignore` excludes them. At the owner's request, untracked (kept on disk) and `.gitignore` extended for build output, editor and OS files, QA screenshots and secret files.
  3. The Xcode project uses the new `project.xcproj` format, not `project.pbxproj`; no test target exists.
  4. Repository name is now `talos-rig` (the product is still Talos).
  5. Otherwise the design copy matched reality.
- Files merged: the first transfer collided with nothing. A second transfer (graph revision 2) arrived on 2026-12-29 as 27 `.incoming` files beside existing ones, plus two new files (`design/docs/09-graph-revision.md`, `design/.gitignore`). Each was merged three-way against the first transfer (`git merge-file`), keeping both the transfer's changes and T-001's edits; no conflicts. Then the `.incoming` copies were deleted.
  - Took the transfer's content: design/README.md, design/docs/03-screens-and-flows.md, design/prototype/HANDOFF.md, showcase.html, css/{app,components,screens,tokens}.css, js/{app,components,icons,mock-data,showcase,strings,test-toolbar}.js, js/screens/graph.js, design/tools/qa-phase{1,2,3}.js, docs/REQUIREMENTS.md, docs/ROADMAP.md, docs/tasks/T-024.
  - Combined both: docs/OPEN-QUESTIONS.md (new OQ-06 text plus T-001 findings in OQ-07, OQ-14).
  - Kept T-001's version (the transfer did not change them): AGENTS.md, docs/ARCHITECTURE.md, docs/tasks/README.md, this file.
  - After merging, all checks were run again: qa-phase1 101/101, qa-phase2 122/122, qa-phase3 231/231, lint-tokens clean, contrast-check all pass; Cargo and Xcode as below.
- How each requirement was checked: `cargo build --workspace`, `cargo test --workspace` (1 passed), `cargo fmt --all --check`, `cargo clippy --workspace --all-targets -- -D warnings`, `xcodebuild ... build` (BUILD SUCCEEDED), app launched and quit, `qa-phase1` 95/95, `qa-phase2` 121/121, `qa-phase3` 166/166, `lint-tokens` clean, `contrast-check` 0 failing. Branch protection checked with `gh api`.
- Decisions proposed (for the owner): add a macOS test target in T-010.
- Questions added to OPEN-QUESTIONS.md: none new; OQ-07 and OQ-14 updated (where `rig-local` lives; branch rules and merge method).
- Files changed: .gitignore, AGENTS.md, docs/ARCHITECTURE.md, docs/OPEN-QUESTIONS.md, docs/tasks/README.md, this file.
- Reviewer and verdict: accepted by the owner on 2026-12-29 ("lets start building").
