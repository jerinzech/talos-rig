# Decisions

Every decision that binds the build, with where it came from. Agents do not change this file on their own: propose a change in `OPEN-QUESTIONS.md` and wait for the owner.

Source codes:

- **[P]** the original context package.
- **[C]** a correction the owner gave in conversation.
- **[A]** the owner's written answer in `design/docs/08-answer-sheet.md` (question number given).
- **[D]** the default in the answer sheet, in force because the owner left the answer blank. Treat as decided, but see OQ-01.
- **[E]** an assumption accepted earlier in the design engagement.

## Product and platform

| ID | Decision | Source |
|---|---|---|
| D-001 | Talos (project name `talos-rig`) is open source under the Apache License 2.0. The names "talos" and "talos-rig" stay with the project (the licence grants no trademark rights). Issues and feature requests go through GitHub. | [A] Q51 |
| D-002 | One Rust core, three native apps. macOS is built first (SwiftUI, Liquid Glass). Windows (WinUI 3) and Linux (native toolkit, GTK 4 + libadwaita unless changed, OQ-15) are required targets on the roadmap, after macOS. | [C], [D] Q43, [A] Q22 |
| D-003 | Minimum macOS 26. Reference machine: Apple silicon with 16 GB. Windows and Linux desktop baselines are not set (OQ-15). | [D] Q44, [A] Q22 |
| D-004 | Distribution: direct download from GitHub and the website, and Homebrew. Not sandboxed. Updates through a built-in updater and through Homebrew. | [A] Q45 |
| D-005 | Terminals are Ghostty, packaged with Talos (libghostty). Harness interfaces are the vendors' own CLIs running in those terminals; Talos draws only the pane header. Where libghostty cannot be embedded, the fallback is "the default terminal for now" (meaning to confirm, OQ-04). | [C], [A] Q46 |
| D-006 | English only in v1. All strings are externalized. | [D] Q50 |
| D-007 | A project must be a Git repository. | [D] Q36 |
| D-008 | Sessions keep running when the window closes or the app quits. The core therefore runs as its own background process. | [D] Q37 |
| D-009 | "Org" is removed from the scope card. | [D] Q47 |
| D-010 | Workspaces: Talos groups projects under an umbrella workspace. Details open (OQ-05). | [A] note after Q36 |
| D-011 | Archiving a project hides it and ends its sessions after a confirmation. Nothing on disk is deleted. | [D] Q49 |
| D-012 | Out of scope: cloud sync, collaboration, charging users (billing), mobile. Showing what providers cost is in scope (D-093). | [P], [A] |

## The rig

| ID | Decision | Source |
|---|---|---|
| D-020 | Talos does both: it hosts and supervises harness CLIs, and the rig makes direct calls for functions that have no CLI and for housekeeping. Local models are a first-class option (the owner's example: custom Bonsai models). | [A] Q1 |
| D-021 | A provider is one of three kinds: `cli` (a harness CLI), `service` (a web service called with a key), `local` (a model on this machine). | [D] Q2, [A] Q1 |
| D-022 | Agents reach functions as tools that Talos offers to every harness; the user reaches them through the router. | [D] Q3 |
| D-023 | A Project Orchestrator is an agent run by the `planner` function, or a harness CLI that orchestrates. Text typed in the router is processed by the rig (local or cloud model, the user's choice), which routes it to the right project and then to that project's orchestrator. | [A] Q4 |
| D-024 | `rig-local` is the owner's own lightweight router and orchestration engine with guardrails. It works with a local model or with cloud models. Its code and interface are not in this context (OQ-07). | [A] Q5 |

## Functions

| ID | Decision | Source |
|---|---|---|
| D-030 | A function is a named job with an ordered list of providers (first is primary, the rest are fallbacks) and a set of attached skills. Each provider has: service or CLI, auth, model name, effort. | [A] Q6, owner's description |
| D-031 | Functions are configured per project, with an option to use the same setting for all projects. | [A] Q7 |
| D-032 | Fallback is automatic on an error, a rate limit or a timeout. Talos asks first when a budget is reached. Fallback on quality happens only if the user turns it on (OQ-10). | [A] Q8 |
| D-033 | Auth in v1: an API key, or the vendor CLI's own sign-in. | [D] Q9 |
| D-034 | Keys live only in the system credential store (Keychain, Windows Credential Manager, Secret Service). Never in project files, logs or events. | [D] Q10 |
| D-035 | "Effort" is shown only for models that support it. Other services get a free-form options field. | [D] Q11 |
| D-036 | A skill is a folder of instructions, stored per user and per project, copied or linked into each harness's own skill location. | [D] Q12 |
| D-037 | Midjourney was only an example. No image service is named; `imageengine` ships without a provider. | [A] Q13 |
| D-038 | Functions shipped by default: `imageengine`, `planner`, `executor`, `auditor`, `design`, `refactor`, `security`, `testing`, `summarizer`. Users can add their own. | [D] Q14 |
| D-039 | Board tags and functions are one list: a card's tag chooses its function by default, and the user can change it when dispatching. | [D] Q15 |
| D-040 | A graph node shows its function. One function can run several agents at once. | [D] Q16 |

## Context orchestration

| ID | Decision | Source |
|---|---|---|
| D-050 | Jobs in order of importance: (a) a short brief for the next agent when work moves or falls back, (b) a shared project memory all agents read, (c) deciding which files and documents each agent is given. Trimming a full context is left to each CLI. | [D] Q17 |
| D-051 | Project knowledge lives in the repository and is committed. Per-task briefs live in Talos's own store. | [D] Q18 |
| D-052 | On a fallback in the middle of a task, the card, a summary and the changes so far carry over. The full transcript never does. | [D] Q19 |
| D-053 | The outgoing agent writes the summary if it can still answer; otherwise the `summarizer` function does. | [D] Q20 |
| D-054 | The user can see what an agent was given, and edit it before it is sent. | [D] Q21 |

## Lean rig

| ID | Decision | Source |
|---|---|---|
| D-060 | Five rules: (1) Talos measures its own token use separately from the agents' work. (2) Anything code can do never calls a model. (3) Housekeeping goes to a small local model or is skipped; it is never silently sent to an expensive model. (4) Handoffs carry a short brief, not a transcript; auditors read the diff, not the repository. (5) A fallback runs only on defined triggers, never at the same time as the primary. | [A] |
| D-061 | Talos does not download models in v1; it uses what is already on the machine. A later version suggests lightweight models that can be downloaded from Hugging Face. | [A] Q23 |
| D-062 | A local model does housekeeping by default and can be a provider if the user chooses it. It also handles project routing (see ARCHITECTURE 7 for how this fits rule 2). | [A] Q24 |
| D-063 | Talos shows its own overhead and warns above 5% of the agents' tokens. No hard cap in v1. | [D] Q25 |
| D-064 | With no local model available, housekeeping goes to a cloud provider only if the user turns that on; otherwise those steps are skipped. | [D] Q26 |

## Approvals and safety

| ID | Decision | Source |
|---|---|---|
| D-070 | Talos reads and answers permission prompts through each CLI's own hooks. A CLI without hooks gets "Answer in the terminal". | [D] Q27 |
| D-071 | An approval rule matches a command pattern, applies to one project, does not expire, and is listed and removable in Settings. | [D] Q28 |
| D-072 | A fixed list of commands is never auto-approved (contents: OQ-18). Talos relies on each CLI's own sandbox and does not sandbox agents itself. | [D] Q29 |
| D-073 | "Stop everything" interrupts agents (they stay, as with Ctrl+C). It exists per project and for all projects, behind a confirmation that lists the agents. | [D] Q30 |

## Review, Git and worktrees

| ID | Decision | Source |
|---|---|---|
| D-080 | The diff view is built in and read-only. Selecting text offers "Send comment to agent" as a follow-up. | [A] Q31 |
| D-081 | One worktree per agent, under the project's `wt/` folder, on a branch named `talos/<agent-name>`. Cleaned up after merge, on confirmation. | [D] Q32 |
| D-082 | Accepted work lands by local merge or by pull request. GitHub through the `gh` CLI. | [D] Q33 |
| D-083 | On a conflict Talos warns, and the second agent waits until the first has finished editing the file. How this works with one worktree per agent is open (OQ-03). | [A] Q34 |
| D-084 | Each project has a test command. Talos runs it on request and shows the result in review. | [D] Q35 |

## History, cost and privacy

| ID | Decision | Source |
|---|---|---|
| D-090 | History (terminal output and prompts) is stored on this machine only, for 30 days, and can be turned off per project. | [A] Q38 |
| D-091 | Privacy promise: "Stored on this machine. Data is sent only to the providers you configure. Talos does not collect data for its own use and does not send data to Talos servers." | [A] Q38 |
| D-092 | What may leave the machine besides provider calls: update checks; crash reports only when the user chooses to send one; and anonymised telemetry limited to active users, type of device and harness used. The telemetry line conflicts with the promise above (OQ-02). | [A] Q38, Q42 |
| D-093 | Prices come from what each CLI or provider reports. Without a price, Talos shows tokens only, marked "no price". | [D] Q39 |
| D-094 | At a budget: warn at 80%, ask at 100%. Agents are never stopped without asking. | [D] Q40 |
| D-095 | Resume uses the CLI's own resume where it exists; otherwise a new session starts from a summary. | [D] Q41 |

## Interface

| ID | Decision | Source |
|---|---|---|
| D-100 | The four outer panels never move; they only collapse and expand, per panel and per rail. Panel 4's pending count stays visible when collapsed. | [P] |
| D-101 | Panels 3 and 4 stay Event Bus and Approvals & Rig Telemetry. Review and history are panes. Functions and budgets are in Settings. Cost joins rig telemetry. | [D] Q48 |
| D-102 | The graph is revised: projects are drawn at different sizes by state (active, passive, inactive) with the one in focus highlighted; the graph is a vertical tree with sub-agents and nodes; the user can zoom into one agent to see its activity in the graph and in the terminal panes; interaction is refined and accessibility extended. Details open (OQ-06). | [A] note after Q36 |
| D-103 | Design reference: `design/` (tokens, components, shell, panels, board, router, states, microcopy). The graph in the prototype is superseded by D-102 where they differ. See `design/README.md` for what is current. | [E], [D] Q57, Q58 |
| D-104 | Accessibility: WCAG 2.2 AA at minimum, full keyboard use, visible focus, system text size and contrast settings respected. | [P], [E] |
| D-105 | Performance targets: 20+ projects, 50+ agents, 500+ events, 100+ board cards, panel collapse under 100 ms, 60 frames per second. | [P] |

## How the work is done

| ID | Decision | Source |
|---|---|---|
| D-110 | Build agents: OpenCode, Mistral Vibe, agy (Google Antigravity CLI), Perplexity CLI, and possibly pi. One `AGENTS.md` at the repository root is the entry point; all five read it (sources in `AGENTS.md` notes, ARCHITECTURE 17). | [A] Q52 |
| D-111 | To-dos are Markdown files in the repository, one per task (`docs/tasks/`). | [D] Q54 |
| D-112 | Order of delivery: v1 = the original package plus approval rules, stop everything, function presets and the harness setup check. Then review, worktrees, context orchestration and the lean rig. Then cost, history, conflict warnings and archiving. No date. | [D] Q55 |
| D-113 | Review of work on Talos itself: an auditor agent first, then the owner. Tests and lint are required for a task to count as done. | [D] Q56 |
| D-114 | The whole design folder (prototype, tokens, handoff, screen specification, QA tools) goes into the repository as `design/`. | [D] Q57 |
| D-115 | The context files are generated from the copy of the project used for design, and the owner transfers them. The real repository's contents and conventions were not provided (OQ-14). | [A] Q53 |
