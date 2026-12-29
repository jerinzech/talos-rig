# T-034 Credentials and what leaves the machine

- State: todo
- Claimed by: —
- Milestone: M3
- Depends on: T-032
- Suggested role: executor
- Requirements: R-FUNC-04, R-PRIV-02, R-PRIV-03
- Open questions: OQ-02
- Interface work: no

## Goal

Keys in the system credential store only, and a proven list of what Talos sends over the network.

## Read first

- docs/ARCHITECTURE.md sections 12 and 15
- docs/DECISIONS.md (D-034, D-091, D-092)
- docs/OPEN-QUESTIONS.md (OQ-02)

## Do

1. Implement the `secrets` module on Keychain, behind an interface that Windows and Linux can implement later.
2. Entering a key never echoes it; it can be replaced or removed, not viewed.
3. A test stores a marker key, runs a scripted session and searches the store, logs, events, history and error text for it.
4. A test captures network traffic during a scripted session and compares it with the allowed list.
5. Write the Privacy text.
6. **Telemetry: do not build.** It waits for OQ-02.

## Done when

- [ ] Both tests pass and run in CI.
- [ ] The Privacy text matches D-091.
- [ ] Build, tests and lint pass.
- [ ] The report below is filled in.

## Not in this task

- Telemetry.

## Report

_Filled in by the agent that did the task._

- What was done:
- How each requirement was checked:
- Decisions proposed (for the owner):
- Questions added to OPEN-QUESTIONS.md:
- Files changed:
- Reviewer and verdict:
