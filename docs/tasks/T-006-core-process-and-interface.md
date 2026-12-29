# T-006 Core process and interface

- State: todo
- Claimed by: —
- Milestone: M0
- Depends on: T-003
- Suggested role: executor
- Requirements: R-PLAT-01, R-PLAT-02
- Open questions: none
- Interface work: no

## Goal

The core runs as its own process and apps talk to it through one versioned interface.

## Read first

- docs/ARCHITECTURE.md sections 1, 3 and 4

## Do

1. Choose the message encoding and how Swift will bind to it; write the choice and its reasons in the report as a proposed decision.
2. Define the interface in one schema file. Start with: handshake with version, subscribe to events, ping.
3. Implement the core as a long-running process: start, single instance per user, clean shutdown, restart without losing stored state.
4. Implement the local socket, limited to the current user.
5. Add `talos-rig-cli` as a thin client for tests and scripts.
6. Write tests for the handshake, a version mismatch, and reconnect after the core restarts.

## Done when

- [ ] Two clients connect at once and both receive events.
- [ ] A client with the wrong version is refused with a clear message.
- [ ] Killing and restarting the core is survived by a connected client.
- [ ] Build, tests and lint pass.
- [ ] The report below is filled in.

## Not in this task

- Sessions, storage and everything else in section 3.

## Report

_Filled in by the agent that did the task._

- What was done:
- How each requirement was checked:
- Decisions proposed (for the owner):
- Questions added to OPEN-QUESTIONS.md:
- Files changed:
- Reviewer and verdict:
