# T-002 Licence, notice and repository basics

- State: done
- Claimed by: Perplexity Computer
- Milestone: M0
- Depends on: T-001
- Suggested role: executor
- Requirements: R-PLAT-05
- Open questions: none
- Interface work: no

## Goal

Make the repository a proper Apache-2.0 open-source project.

## Read first

- docs/DECISIONS.md (D-001)

## Do

1. Add `LICENSE` with the unmodified Apache License 2.0 text taken from https://www.apache.org/licenses/LICENSE-2.0.txt. Do not type it from memory.
2. Add `NOTICE` naming the project and its copyright holder. Ask the owner for the holder's name if the repository does not state it; until then leave a clearly marked line and say so in the report.
3. Add or update `README.md`: what Talos is (from `docs/PRODUCT.md`), its state, how to build, where issues go (GitHub), a line that the names "talos" and "talos-rig" are not licensed for reuse.
4. Choose a source-file header convention (an SPDX identifier line is enough), write it into `AGENTS.md` under Conventions, and apply it to existing source files.
5. Set the licence field in every Cargo manifest.
6. Check `.gitignore` covers build output, editor files and local Talos data.

## Done when

- [x] `LICENSE` is byte-identical to the official text.
- [x] Manifests declare the licence.
- [x] The header convention is written down and applied.
- [x] Build, tests and lint pass.
- [x] The report below is filled in.

## Not in this task

- Choosing a contributor agreement or a code of conduct; ask the owner.

## Report

- What was done:
  1. `LICENSE` downloaded from https://www.apache.org/licenses/LICENSE-2.0.txt. Note: it first entered `master` through the owner's auto-commit 86bb05b, which picked up the downloaded file from the working folder; the content is the unmodified official text.
  2. `NOTICE` names Talos (talos-rig) and the repository. The copyright holder is not stated anywhere in the repository; at the owner's request NOTICE has no copyright line, only a TODO at the end.
  3. `README.md` added: what Talos is (from PRODUCT.md), state, build commands, issues on GitHub, the names line.
  4. Header convention: an SPDX line (`SPDX-License-Identifier: Apache-2.0`) in the file's comment form, written into AGENTS.md Conventions and applied to `lib.rs`, the two Swift files, and every JavaScript and CSS file under `design/` (after the `#!` line where one exists).
  5. `license = "Apache-2.0"` in `crates/talos-rig-core/Cargo.toml`, the only crate manifest.
  6. `.gitignore` (extended in T-001) covers build output, Xcode/editor/OS files and secret files. Local Talos data: its location is not defined yet (T-007); nothing in the repository writes it, so no rule was added.
- How each requirement was checked: `curl -sS https://www.apache.org/licenses/LICENSE-2.0.txt | cmp - LICENSE` identical; `cargo metadata` shows `Apache-2.0`; `cargo build`, `cargo test`, `cargo fmt --all --check`, `cargo clippy --workspace --all-targets -- -D warnings` pass; `xcodebuild` BUILD SUCCEEDED; qa-phase1 101/101, qa-phase2 122/122, qa-phase3 231/231, lint-tokens and contrast-check pass with the headers in place.
- Decisions proposed (for the owner): name the copyright holder for NOTICE (for example your legal name, or "The Talos authors").
- Questions added to OPEN-QUESTIONS.md: none.
- Files changed: LICENSE, NOTICE, README.md, AGENTS.md, crates/talos-rig-core/Cargo.toml, crates/talos-rig-core/src/lib.rs, apps/TalosMac/TalosMac/{MyApp,ContentView}.swift, design/**/*.js, design/**/*.css, docs/tasks/T-002 and README.
- Reviewer and verdict: accepted by the owner on 2026-12-29 ("proceed").
