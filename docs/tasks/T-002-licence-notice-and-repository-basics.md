# T-002 Licence, notice and repository basics

- State: claimed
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

- [ ] `LICENSE` is byte-identical to the official text.
- [ ] Manifests declare the licence.
- [ ] The header convention is written down and applied.
- [ ] Build, tests and lint pass.
- [ ] The report below is filled in.

## Not in this task

- Choosing a contributor agreement or a code of conduct; ask the owner.

## Report

_Filled in by the agent that did the task._

- What was done:
- How each requirement was checked:
- Decisions proposed (for the owner):
- Questions added to OPEN-QUESTIONS.md:
- Files changed:
- Reviewer and verdict:
