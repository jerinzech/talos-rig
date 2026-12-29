# Glossary

| Word | Meaning in Talos |
|---|---|
| Talos | The desktop app. The project and repository are named `talos-rig`. |
| Rig, core | `talos-rig-core`: the Rust background process that owns sessions, events, approvals, functions, context and storage. The apps are views of it. |
| App | The native window for one platform (SwiftUI on macOS, WinUI 3 on Windows, a native toolkit on Linux). |
| Workspace | An umbrella that groups projects. |
| Project | One Git repository added to Talos, with its orchestrator, agents, terminals and board. |
| Project Orchestrator | The agent (or orchestrating harness CLI) that manages one project's agents. |
| Router | The prompt bar. `@project` addresses a project, `/command` runs a Talos command, `!command` runs a shell command. Plain text goes to an orchestrator. |
| Harness | A vendor's coding-agent CLI (Claude Code, Codex CLI, agy and others) running in a terminal inside Talos. |
| `rig-local` | The owner's own lightweight router and orchestration engine, usable with local or cloud models. |
| Session | One running process in a PTY: a harness or a plain terminal. |
| Agent | A harness session doing a job. A sub-agent is an agent started by another agent. |
| Pane | A session, the board, a review or a history view shown in the pane strip. |
| Pane strip | The row of panes in the centre of the window. |
| Graph | The tree of a project's orchestrator, agents and sub-agents. |
| Panel 1–4 | The four fixed outer panels: Projects, Agents & PTYs, Event Bus, Approvals & Rig Telemetry. |
| Board | A project's four-column board: Future Plans, Building, Review, Completed. |
| Card | One item on the board. |
| Dispatch | Starting an agent from a card. |
| Function | A named job (planner, executor, auditor, imageengine and others) with an ordered list of providers and attached skills. |
| Provider | What does a function's work: a harness CLI, a web service, or a local model. |
| Fallback | The next provider in a function's list, used when the one before it fails. |
| Skill | A folder of instructions attached to a function and handed to the provider. |
| Approval | A harness asking permission to run something. |
| Approval rule | A saved "always allow this command pattern in this project". |
| Brief | The short handoff text an agent receives: task, decisions, files touched, where the changes are, what is open. |
| Project memory | Knowledge about a project that all its agents read; kept in the repository. |
| Housekeeping | Small model jobs Talos does for itself: summaries, digests, titles, sorting approvals, routing. |
| Overhead | Tokens Talos spends on housekeeping, shown separately from the agents' tokens. |
| Worktree | A Git worktree; each agent gets its own. |
| Review | The pane that shows an agent's changes (diff, files, test result) before they are accepted. |
| History | Stored terminal output and prompts of past sessions, on this machine. |
| Event Bus | The stream of events from orchestrators, agents, terminals and the board. |
| Rig telemetry | Tokens, context use and cost per agent, shown in Panel 4. Not the same as usage telemetry sent to developers. |
| Setup check | The check of which harness CLIs and local models are installed and signed in. |
| Decision (D-nnn) | An entry in `DECISIONS.md`. |
| Requirement (R-…) | An entry in `REQUIREMENTS.md`. |
| Open question (OQ-nn) | An entry in `OPEN-QUESTIONS.md`. |
| Task (T-nnn) | A file in `docs/tasks/`. |
