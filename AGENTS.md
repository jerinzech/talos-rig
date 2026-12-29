# Talos — instructions for agents

Talos is a native desktop app for running many AI coding agents across several repositories from one window: real Ghostty terminals side by side, a graph of who is doing what, approvals in one place, a board that turns plans into work. One Rust core (`talos-rig-core`), one native app per platform, macOS first. Open source, Apache-2.0.

**State of the code:** scaffolding only. Almost everything is still to be built. The documents below say what to build and in what order.

## Read in this order

1. This file.
2. `docs/tasks/README.md`, then the task you are taking.
3. Whatever that task lists under "Read first".

Reference, when a task points you there:

| File | What it holds |
|---|---|
| `docs/PRODUCT.md` | What Talos is, for whom, the features, what is out of scope |
| `docs/DECISIONS.md` | What the owner decided. Binding. |
| `docs/REQUIREMENTS.md` | Numbered requirements, each with the check that proves it |
| `docs/ARCHITECTURE.md` | The parts, the data model, how each feature works; marked Decided, Proposed or Open |
| `docs/ROADMAP.md` | Milestones in order |
| `docs/OPEN-QUESTIONS.md` | What is undecided, with the default to build to |
| `docs/REVIEW.md` | What a reviewer checks; the report form |
| `docs/GLOSSARY.md` | The words Talos uses |
| `design/README.md` | The design reference: what is current, what is superseded, how to run the prototype |

Do not read everything up front. Read what your task names.

## How to work

1. Take the lowest-numbered task in `docs/tasks/` whose state is `todo` and whose dependencies are `done`, unless the owner names one. **T-001 comes before everything.**
2. Claim it: set `State: claimed` and your name in the task file, and commit that alone first.
3. Work on a branch named `task/T-nnn`. One task per branch.
4. Do what the task says under "Do", in order. Stay inside the task.
5. Prove every item under "Done when". Run the commands; do not assume.
6. Fill in the task's report, set `State: review`, update the table in `docs/tasks/README.md`.
7. An auditor reviews with `docs/REVIEW.md`. The owner accepts.

## Rules

1. **Never invent a project fact.** If something is not in these documents or the code, it is unknown. Add it to `docs/OPEN-QUESTIONS.md` and, if it blocks you, stop.
2. **`docs/DECISIONS.md` is binding.** Do not change it. To propose a change, write it in your task report.
3. **Open questions have defaults.** Build to the default, keep it easy to change, and never present it as decided.
4. **Proposed parts of the architecture may be improved**, but say so in your report with the reason, and get it reviewed.
5. **Stop where a task says stop.** Steps marked "Design step first" or "Stop" need the owner's approval before you continue.
6. **No secrets, anywhere.** No keys, tokens or credentials in code, tests, fixtures, logs, documents or commit messages.
7. **Logs never contain** terminal content, prompts, commands, file contents or keys.
8. **Native interface.** `design/prototype` is a reference for layout, behaviour and wording. Do not port its HTML, CSS or JavaScript. Use the shared tokens; write no colour, size or font by hand.
9. **Accessibility is part of done** for every interface task: keyboard, visible focus, correct names and roles, contrast, reduced motion, larger text.
10. **Nothing outside the task.** No extra features, no drive-by refactors, no dependency added without a reason in the report. Dependencies must be compatible with Apache-2.0.
11. **Do not change the user's machine.** Never edit a harness CLI's global configuration, Git configuration or shell profile without asking.
12. **Tests and lint must pass** before a task goes to review.
13. **Do not let builds pile up.** Keep all build output inside `target/` (Xcode with `-derivedDataPath target/xcode`); never commit binaries. Run `scripts/prune-builds.sh` when you finish a task.

## Several agents at once

Other agents may be working in this repository at the same time.

- Commit only files you changed for your task.
- Never run commands that discard other people's work: no `git reset --hard`, `git clean`, `git checkout .`, `git stash` of files you did not change, no force push.
- Do not edit another task's files or a task claimed by someone else.
- If two tasks need the same file, the lower-numbered task goes first; the other waits or rebases.

## When to stop and ask the owner

- A requirement cannot be met as written.
- Two documents disagree and the order below does not settle it.
- A task depends on an open question marked "Blocks".
- You are about to delete data, rewrite history, or change something outside the repository.
- A spike shows that a decision cannot hold.

Say what you found, what the options are, and which you recommend. Then wait.

## Which document wins

The owner's latest instruction, then `docs/DECISIONS.md`, then `docs/REQUIREMENTS.md`, then the task file, then `docs/ARCHITECTURE.md`, then `design/`. If the code disagrees with all of them, the code is wrong or the documents are stale: report it, do not pick silently.

## Commands

Verified by T-001 on macOS (arm64) with rustc/cargo 1.100.0, Xcode 27.3, Node 26.15 and Google Chrome. Run from the repository root (`talos-rig`). All passed.

- **Everything CI checks, in one command:** `scripts/check.sh` (add `--no-app` to skip the macOS app). CI is `.github/workflows/ci.yml` and runs on every push and pull request.
- Licence headers: `scripts/check-headers.sh`. Secrets in Git history: `scripts/check-secrets.sh` (gitleaks; fetched into `target/tools/` if it is not installed).
- Core build: `cargo build --workspace`
- Core tests: `cargo test --workspace`
- Format check: `cargo fmt --all --check`
- Lint: `cargo clippy --workspace --all-targets -- -D warnings`
- macOS app build: `xcodebuild -project apps/TalosMac/TalosMac.xcodeproj -scheme TalosMac -configuration Debug -derivedDataPath target/xcode build`
- macOS app run: `open target/xcode/Build/Products/Debug/TalosMac.app`
- macOS app tests: none yet (the project has no test target).
- Design prototype: open `design/prototype/index.html` in a browser.
- Remove old build output: `scripts/prune-builds.sh` (add `--dry-run` to list only). It deletes anything in `target/` (Cargo and Xcode) untouched for 7 days (`TALOS_PRUNE_DAYS`), and if `target/` is still over 4 GB (`TALOS_PRUNE_MAX_MB`) anything older than a day. Git runs it in the background after checkout and merge once `.githooks/` is enabled (`git config core.hooksPath .githooks`, only with the owner's consent; see rule 11).
- Design checks (need Node and Chrome): `node design/tools/qa-phase1.js`, `qa-phase2.js`, `qa-phase3.js`, `lint-tokens.js`, `contrast-check.js`.

## Conventions

- Language: English for code, comments, documents and interface text. Plain words.
- Rust: stable toolchain, edition 2024, no warnings.
- Swift: SwiftUI, system controls first.
- Every user-facing string goes through the string catalog.
- Commits: one task per branch; the subject starts with the task number, for example `T-014 Add Project flow`.
- Source-file header: the first line of every source file (Rust, Swift, JavaScript, CSS, shell) is an SPDX licence identifier in that language's line-comment form, for example `// SPDX-License-Identifier: Apache-2.0`. Nothing else; copyright is in `NOTICE`. Not for Markdown, JSON, generated or vendored files.

## About this file

Keep it short and keep it a regular file at the repository root. It is read automatically by OpenCode, Mistral Vibe (in a trusted folder), Antigravity `agy`, pi, and the Perplexity CLI (on a device, not in Cloud). Some of them do not expand `@file` references, so this file names documents in plain words instead of importing them.
