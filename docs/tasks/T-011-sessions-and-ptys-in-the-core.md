# T-011 Sessions and PTYs in the core

- State: todo
- Claimed by: —
- Milestone: M1
- Depends on: T-004, T-008
- Suggested role: executor
- Requirements: R-SESS-01, R-SESS-04, R-PLAT-02
- Open questions: OQ-12
- Interface work: no

## Goal

The core starts, feeds, resizes, watches and restarts processes in PTYs, and keeps them alive without the app.

## Read first

- docs/research/terminal-embedding.md
- docs/ARCHITECTURE.md sections 3 and 5

## Do

1. Implement the `sessions` module following the design accepted in T-004.
2. Start a process in a project folder with an environment and arguments; write input; resize; detect exit and its code; restart.
3. Attach and detach viewers without disturbing the process; a new viewer gets enough recent output to draw the screen.
4. Publish session events (started, output activity, exited) without content.
5. Tests with the fake harness scripts: exit codes, restart, attach after detach, 60 sessions at once.

## Done when

- [ ] A shell started through the CLI client survives the client exiting and can be attached again.
- [ ] Exit and restart are reported correctly.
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
