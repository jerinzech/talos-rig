# Roadmap

Milestones in order (D-112). No dates. A milestone is finished when its exit check passes and the owner agrees. Tasks are in `docs/tasks/`; the table in `docs/tasks/README.md` lists them with their state.

| M | Name | Delivers | Exit check |
|---|---|---|---|
| M0 | Foundations | The context reconciled with the real repository; licence; CI; the two spikes that can change the architecture (terminal and PTY, harness capabilities); core skeleton, interface, data model, events; performance fixture; macOS app skeleton connected to the core | The app launches, connects to the core, shows "connected", and survives the core restarting. Both spike reports are accepted. |
| M1 | Multiplexer | Projects, sessions in real Ghostty terminals, the four panels' frame, Panels 1 and 2, the pane strip, spawn dialogs, layout restore, sessions surviving quit, logging rules | Add two repositories, run three harnesses and two shells side by side, quit and reopen: everything is still there. |
| M2 | Orchestration | Event Bus, status and approvals through hooks, Panel 4, the revised graph, board and dispatch, router, palette, settings, first run and every shell state, an accessibility and performance pass | A new user goes from first launch to an agent working on a dispatched card, answers an approval from Panel 4, and never needs the pointer. |
| M3 | v1 | Functions with providers and skills, tools for agents, credentials, setup check, approval rules, stop everything, fallback on errors, packaging, signing, updater, Homebrew | **v1.0**: every requirement marked M0–M3 passes; a signed build installs by download and by Homebrew and updates itself. |
| M4 | Trust | Worktrees per agent, review pane, merge and pull request, model routing in the rig, context orchestration, the lean rig (overhead meter, local housekeeping) | An agent's work is reviewed, commented, fixed and merged without leaving Talos; a forced fallback hands over with a brief; overhead stays under 5% in the scripted session. |
| M5 | Control | Cost and budgets, history with search and resume, conflict warnings, archive, workspaces | A month-old project can be searched, a budget warns and asks, two agents touching one file are caught before merge. |
| M6 | Windows | The WinUI 3 app on the same core | The v1 acceptance list passes on Windows. |
| M7 | Linux | The native Linux app on the same core | The v1 acceptance list passes on Linux. |

## Order inside a milestone

Follow the `Depends on` line of each task. Inside M0 the order is fixed: T-001 first, then T-002 and T-003, then the spikes T-004 and T-005, then the rest.

## What is deliberately late

- **Workspaces interface (M5).** The data model carries `workspaceId` from M0 so nothing has to migrate. The feature itself is not specified enough to build earlier (OQ-05).
- **Model routing (M4).** v1 routes by `@project` and the focused project. Routing by a model needs the lean-rig meter to exist first.
- **Windows and Linux (M6, M7).** The core is written portable from the first day (no macOS-only calls outside `apps/TalosMac`), and CI builds the core on all three systems from M0.

## What can change the plan

- T-004 or T-005 failing: the owner decides before M1 starts.
- The owner's verdict on graph revision 2 (OQ-06): T-024 does not build until `design/docs/09-graph-revision.md` is approved or corrected.
- Any open question marked "Blocks" in `OPEN-QUESTIONS.md`.
