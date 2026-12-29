# T-005 Spike: what each harness CLI allows

- State: todo
- Claimed by: —
- Milestone: M0
- Depends on: T-001
- Suggested role: planner
- Requirements: R-APPR-01, R-FUNC-08, R-SESS-05
- Open questions: OQ-08, OQ-11
- Interface work: no

## Goal

Find out, per CLI, whether Talos can read status, answer permission prompts, register tools, see sub-agents and resume sessions. Approvals, functions and the graph all depend on the answers.

## Read first

- docs/ARCHITECTURE.md sections 6, 8 and 16
- docs/OPEN-QUESTIONS.md (OQ-08, OQ-11)

## Do

1. For Claude Code, Codex CLI, agy and the owner's `rig-local` (if T-001 found it), read the vendor's current documentation and test on this machine. Other CLIs the owner uses (OpenCode, Mistral Vibe, pi) may be added as extra columns.
2. Fill a table in `docs/research/harness-matrix.md` with one row per capability: start with a first instruction; choose model and effort; report status (working, waiting, idle); raise a permission request to an outside program and accept its answer; register a tool server automatically at start; report sub-agents; report tokens, context and cost; resume a session; run one prompt without the interface; where skills and instruction files are read from.
3. For every cell give: yes, no or partly; how (flag, hook name, file); the version tested; a link to the vendor document.
4. For each "no", say what the interface must show instead (for example "Answer in the terminal").
5. List anything that needs a setting changed in the user's CLI configuration, because Talos must ask before changing it.

## Done when

- [ ] The matrix is complete, with versions and links, and every "yes" was observed, not assumed.
- [ ] A short list states which CLIs get first-class support in v1 and what each is missing.
- [ ] Build, tests and lint pass.
- [ ] The report below is filled in.

## Not in this task

- Writing the adapters (T-021, T-022, T-033).

## Report

_Filled in by the agent that did the task._

- What was done:
- How each requirement was checked:
- Decisions proposed (for the owner):
- Questions added to OPEN-QUESTIONS.md:
- Files changed:
- Reviewer and verdict:
