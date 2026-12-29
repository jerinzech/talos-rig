# Product

## What Talos is

Talos is one desktop window for running many AI coding agents at once, across several code projects, without losing track of them. It answers one question: which of my agents needs me, and where is it?

It brings three things together:

1. **A harness multiplexer.** Start, watch and directly use several coding-agent CLIs (Claude Code, Codex CLI, agy, the owner's `rig-local`, and others) across repositories and Git worktrees.
2. **An orchestrator of orchestrators.** Each project has its own orchestrator that manages its agents, terminals and board. One prompt bar routes to any of them.
3. **A terminal multiplexer.** Real Ghostty terminals sit side by side with the agents in one strip of panes.

## Who it is for

Software engineers, solo builders and tech leads who run several AI coding harnesses, shells and repositories at the same time.

The four personas in `design/docs/01-discovery-and-strategy.md` are assumptions, not research. Do not treat them as facts about users.

## What a user does with it

| Job | How Talos helps |
|---|---|
| Add a repository and start working | Add Project, then spawn an agent or a terminal. |
| See what every agent is doing | The graph, Panel 2 and the Event Bus. |
| Answer agents that are waiting | Approvals collect in Panel 4; rules remove the repetitive ones. |
| Turn a plan into work | Write a card on the board and dispatch it to a function. |
| Talk to any project | The router: `@project`, `/command`, `!command`, or plain text. |
| Check work before accepting it | The review pane: diff, files, test result, comments back to the agent. |
| Keep cost under control | Tokens, context, cost and budgets per project; Talos's own overhead shown separately. |
| Pick the right tool for each job | Functions: each job has a primary provider and fallbacks, with skills attached. |

## Features

From the original package:

- Four fixed, collapsible panels: Projects, Agents & PTYs, Event Bus, Approvals & Rig Telemetry.
- A graph of the focused project's orchestrator, agents and sub-agents.
- A strip of full-height panes: harness CLIs, Ghostty terminals, the board.
- A router prompt bar.
- A four-column board per project with Dispatch.
- Approvals mirrored from the CLIs' own permission prompts.

Added (agreed, not yet designed unless `design/README.md` says so):

| # | Feature |
|---|---|
| A1 | Review of agent work: diff, changed files, test results, comments back to the agent |
| A2 | Approval rules |
| A3 | Worktree and branch handling: create on spawn, merge, pull request, cleanup |
| A4 | Cost, budgets and warnings |
| A5 | History and search of past sessions, and resume |
| A6 | Conflict warnings when agents touch the same files |
| A7 | Stop everything |
| A8 | Function presets: a job, its providers in order, its skills |
| A9 | Harness setup check |
| A10 | Archive a project |
| A11 | Context orchestration |
| A12 | Lean rig: low overhead, local models for housekeeping and routing |
| A13 | Workspaces: group projects under an umbrella |

## Principles

1. **The frame is stable, the centre is fluid.** The four panels never move.
2. **Terminals are real.** Talos does not redraw a harness; it hosts the vendor's CLI.
3. **Native on each platform.** The HTML prototype is a reference for layout, behaviour and wording, not code to port.
4. **Colour is never the only signal.**
5. **Local first.** Data stays on the machine; it goes only to the providers the user configures.
6. **Lean.** Talos does not spend model tokens where code will do, and it shows what it spends.
7. **Nothing irreversible without asking.**

## Out of scope

Cloud sync, collaboration, charging users, mobile. "Org" as a scope.

## Platforms and licence

macOS 26 first, then Windows and Linux desktops. Apache License 2.0.
