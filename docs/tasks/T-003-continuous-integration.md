# T-003 Continuous integration

- State: done
- Claimed by: Perplexity Computer
- Milestone: M0
- Depends on: T-001
- Suggested role: executor
- Requirements: R-PLAT-01
- Open questions: none
- Interface work: no

## Goal

Every change is built, tested and linted automatically, and the core is proven portable from the first day.

## Read first

- AGENTS.md (Commands)
- docs/ROADMAP.md (What is deliberately late)

## Do

1. Add CI that builds and tests the core on macOS, Windows and Linux, and runs format and lint checks with warnings as errors.
2. Add a job that builds the macOS app.
3. Add the licence-header check from T-002.
4. Add a check that fails on secrets committed by mistake.
5. Document in `AGENTS.md` how to run the same checks locally in one command.

## Done when

- [x] A deliberately broken test fails CI; a formatting error fails CI.
- [x] The core builds on all three systems.
- [x] One local command runs what CI runs.
- [x] Build, tests and lint pass.
- [x] The report below is filled in.

## Not in this task

- Release builds and signing (T-037).

## Report

- What was done:
  1. `.github/workflows/ci.yml`, on every push and pull request: **Core** builds and tests the workspace on macos-latest, windows-latest and ubuntu-latest (`RUSTFLAGS=-D warnings`); **Format and lint** runs `cargo fmt --all --check` and `cargo clippy --workspace --all-targets -- -D warnings`; **Licence headers and secrets**; **macOS app** builds TalosMac.
  2. macOS app job runs on `xcode-27` with Xcode 27.3. It first ran on `macos-26`, which has at most Xcode 26.6 and fails with "Unable to read project": the project uses the Xcode 27 `project.xcproj` format.
  3. `scripts/check-headers.sh`: every tracked `.rs`, `.swift`, `.js`, `.css`, `.sh`, `.yml` and `.githooks` file must carry the SPDX line from T-002.
  4. `scripts/check-secrets.sh`: gitleaks 8.30.1 over all Git history. Uses gitleaks from PATH, else downloads the pinned release into `target/tools/` and checks its SHA-256 (nothing installed on the machine).
  5. `scripts/check.sh` runs all of it locally in one command; written into AGENTS.md Commands.
- How each requirement was checked:
  - Broken test and formatting error: throwaway branch `ci-probe/broken` (assert changed to 5, `add` unformatted). Its CI run 52610715871: Core failed on macOS, Windows and Linux; Format and lint failed; the other jobs passed. Branch deleted afterwards.
  - The core builds on all three systems: run 52610709654 on `task/T-003`, every job green.
  - Header check fails on a file without the header (tried locally); gitleaks reports a realistic random `ghp_` token (tried locally on a temporary folder outside the repository).
  - `scripts/check.sh` passes locally: fmt, clippy, build, test, headers, secrets (29 commits, no leaks), macOS app.
- Decisions proposed (for the owner): require these CI jobs on `master` through a branch rule (none exists, OQ-14). Actions are pinned to major versions (`@v4`, `@stable`); pin to commit SHAs if you want stricter supply-chain control.
- Questions added to OPEN-QUESTIONS.md: none.
- Dependencies: gitleaks (MIT), run as a tool, not linked; GitHub actions `actions/checkout` (MIT) and `dtolnay/rust-toolchain` (MIT/Apache-2.0).
- Files changed: .github/workflows/ci.yml, scripts/check.sh, scripts/check-headers.sh, scripts/check-secrets.sh, AGENTS.md, docs/tasks/T-003 and README. Branch based on `task/T-002` (for the header convention) with `master` merged in.
- Reviewer and verdict: accepted by the owner on 2026-12-29 ("proceed").
