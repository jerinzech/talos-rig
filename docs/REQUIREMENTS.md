# Requirements

Numbered requirements with the check that proves each one. "Src" points to `DECISIONS.md` (D-), the original package (P) or an open question whose default is in force (OQ-). "M" is the milestone in `ROADMAP.md`.

Rules for agents:

- A task is done only when every requirement it names passes its check.
- If a requirement cannot be met as written, stop and report; do not weaken it.
- Layout, sizes, states and wording for anything marked **design:** come from `design/` (see `design/README.md` for what is current).

## 1. Platform and foundation

| ID | Requirement | Accepted when | Src | M |
|---|---|---|---|---|
| R-PLAT-01 | The core is one Rust crate family (`talos-rig-core`) with no user-interface code. Every app talks to it through one documented interface. | The macOS app contains no orchestration logic; the interface is described in `docs/ARCHITECTURE.md` and covered by tests. | D-002 | M0 |
| R-PLAT-02 | The core runs as a background process that outlives the app window. | Quit the app with two sessions running; reopen; both sessions are attached and their output since quitting is present. | D-008 | M1 |
| R-PLAT-03 | The macOS app is native SwiftUI on macOS 26 and follows system appearance, text size, contrast and reduced-motion settings. | Each setting changed in System Settings is reflected without restart. | D-002, D-003, D-104 | M1 |
| R-PLAT-04 | Window sizes: minimum 1120 × 700, default 1440 × 900. Size, position and last session are restored on launch. On a missing display the window returns to the main display. | Manual check on one and two displays. | design: 03 §1 | M1 |
| R-PLAT-05 | The repository carries the Apache-2.0 licence text and a notice file; every new source file follows the header convention chosen in T-002. | Files present; CI check passes. | D-001 | M0 |
| R-PLAT-06 | All user-facing strings are externalized, with plural forms and locale-aware dates and numbers. | No string literal in view code; a pseudo-locale build shows no clipped text at +30% length. | D-006 | M1 |
| R-PLAT-07 | Windows (WinUI 3) and Linux (native toolkit) apps reach feature parity with the macOS v1 app, using the same core. | The v1 acceptance list passes on each. | D-002 | M6, M7 |

## 2. Shell and panels

| ID | Requirement | Accepted when | Src | M |
|---|---|---|---|---|
| R-SHELL-01 | Four outer panels (1 and 2 left, 3 and 4 right) never move, shift or scroll away when panes open. Each collapses to its header; each rail collapses to a narrow bar. | With 8 panes open, panel positions are unchanged; collapse and expand work per panel and per rail by pointer and keyboard. | D-100 | M1 |
| R-SHELL-02 | Panel collapse completes in under 100 ms. | Measured on the reference machine with the performance data set (R-PERF-01). | D-105 | M1 |
| R-SHELL-03 | Panel 1 lists projects grouped by state (focused, background, inactive) with name, repository and branch, PTY count, pending/running/done counts and task progress. | Matches design; a project with no report yet shows "–" with a text alternative. | P, design: 03 §2 | M1 |
| R-SHELL-04 | Panel 2 lists harnesses and terminals as a tree (harness, then sub-agents), filterable Current / All, with status, driver, PTY device and open-pane mark. | Matches design; the filter keeps keyboard focus. | P, design: 03 §3 | M1 |
| R-SHELL-05 | Panel 3 is the Event Bus: newest first, text filter, Current / All, virtualized, keeps its scroll position when new events arrive and offers "N new events". | 20,000 events scroll smoothly; a burst of 200 events is drawn once. | P, D-101, design: 03 §7 | M2 |
| R-SHELL-06 | Panel 4 shows pending approvals and rig telemetry. The pending count stays visible when the panel or the rail is collapsed. | Collapse both; the count is visible and correct. | D-100, D-101 | M2 |
| R-SHELL-07 | A command palette (Cmd+K) operates Talos: commands, projects, sessions. It never sends text to a shell or an agent. | Every enabled command is reachable; disabled commands are absent. | design: 03 §10 | M2 |
| R-SHELL-08 | Every shell state has its own presentation: first run, empty, loading, partial, error (core disconnected, reconnecting with backoff), offline, permission denied. | Each state can be forced in a debug build and matches design. | P, design: 03 §0–1 | M2 |
| R-SHELL-09 | Settings has Appearance, Keyboard, Notifications, Privacy, Updates, and (from M3) Functions, Approval Rules, Setup; (from M5) Budgets, History. Changes apply at once. | Sections present per milestone. | D-101, design: 03 §11 | M2+ |

## 3. Graph

The design is `design/docs/09-graph-revision.md` (graph revision 2), built in the prototype and waiting for the owner's approval (OQ-06); its section 16 maps each requirement below to where it is specified. `design/docs/03` section 4 is the earlier graph and is history only (D-102, D-103).

| ID | Requirement | Accepted when | Src | M |
|---|---|---|---|---|
| R-GRAPH-01 | The graph is a vertical tree: project orchestrator, its agents, their sub-agents. | A project with three levels shows three levels; edges follow parent links. | D-102 | M2 |
| R-GRAPH-02 | Projects are drawn at three sizes by state: in focus (largest, highlighted), passive (running in the background), inactive (smallest). | State change resizes the node; size is not the only signal (label or glyph too). | D-102, OQ-06 | M2 |
| R-GRAPH-03 | With no pane open the graph fills the centre. With panes open it becomes a narrow column for the focused project (default 264, range 200–480) and stays interactive. | Resizing works by pointer and keyboard; width is restored on launch. | P | M2 |
| R-GRAPH-04 | The user can zoom into one agent to see its activity: a time-ordered list of what it did, with its terminal pane alongside. | Selecting an action scrolls the pane's history to that point when history is on. | D-102, OQ-06 | M2 (list), M5 (history link) |
| R-GRAPH-05 | A node shows name, function, status, driver and whether it is streaming. A live edge is marked on the node too. | Matches the approved design. | D-040, design: tokens | M2 |
| R-GRAPH-06 | Every graph action works from the keyboard: move between nodes, open, zoom, context menu. Nodes are one Tab stop with arrow keys inside. Each node has an accessible name with status and position in the tree. | Screen-reader pass with VoiceOver; no pointer needed for any action. | D-104 | M2 |
| R-GRAPH-07 | Motion uses the duration and easing tokens and stops when the system asks for reduced motion. | Checked with Reduce Motion on. | D-104 | M2 |
| R-GRAPH-08 | The scope card shows counts for the chosen scope (All, Workspace, Project): need you, running, completed. Each count leads to the matching place. | Counts match Panels 2 and 4 and the board. | D-009, OQ-05 | M2 |

## 4. Sessions, terminals and panes

| ID | Requirement | Accepted when | Src | M |
|---|---|---|---|---|
| R-SESS-01 | Talos starts a harness CLI or a shell in a PTY in a chosen project folder and shows it in a Ghostty terminal pane. | Claude Code, Codex CLI and a shell each start, accept input and resize. | D-005, D-020 | M1 |
| R-SESS-02 | Talos draws only the pane header (name, function, status, driver, size in columns × rows, close). Everything inside the terminal is the CLI's. | No Talos control overlaps terminal content. | D-005 | M1 |
| R-SESS-03 | Panes are full height, side by side, open to the right of the focused pane, each with its own splitter; the strip scrolls horizontally inside the centre only. | Open 6 panes; rails do not move; size text updates while dragging. | P | M1 |
| R-SESS-04 | Session states are shown: starting, running, waiting for approval, idle, exited or crashed (with Restart and the exit code), unknown. | Kill a process; the pane shows the exit and Restart works. | P | M1 |
| R-SESS-05 | A sub-agent with its own PTY opens as its own pane. | Verified with one CLI that starts sub-agents. | design: HANDOFF §10 q11 | M2 |
| R-SESS-06 | Layout (open panes, widths, graph width, collapsed panels and rails, scope) is saved on every change and restored on launch. | Relaunch restores the same layout. | P | M1 |
| R-SESS-07 | Closing a pane does not end its session. Ending a session asks for confirmation when the process is running. | Both behaviours verified. | design: 03 §5 | M1 |

## 5. Board

| ID | Requirement | Accepted when | Src | M |
|---|---|---|---|---|
| R-BOARD-01 | Each project has a board with four columns: Future Plans, Building, Review, Completed. | Cards persist across restarts. | P | M2 |
| R-BOARD-02 | Cards can be created, edited, moved (pointer and keyboard, same result), deleted with Undo. | All four by keyboard only. | design: 03 §6 | M2 |
| R-BOARD-03 | Dispatch on a card starts an agent for it, moves the card to Building and links card and agent both ways. A failed start puts the card back. | Verified, including the failure. | P | M2 |
| R-BOARD-04 | A card's tag chooses its function by default; the user can change it when dispatching. | Dispatching a "Security" card preselects `security`. | D-039 | M3 |
| R-BOARD-05 | 100+ cards stay responsive. | Performance data set. | D-105 | M2 |

## 6. Router

| ID | Requirement | Accepted when | Src | M |
|---|---|---|---|---|
| R-ROUT-01 | The prompt bar accepts `@project`, `/plan`, `/kanban`, `/ghostty`, `/spawn`, `/approve-all`, `!command`, and plain text. | Each works; unknown commands and projects are refused with a message and the text is kept. | P | M2 |
| R-ROUT-02 | A `!command` names its project, folder and "new terminal" before it can be sent, and runs in a new terminal pane. | Verified. | design: 03 §9 | M2 |
| R-ROUT-03 | Routing uses code first: an explicit `@project` or `/command` is never sent to a model. | Overhead meter shows zero tokens for explicit routes. | D-060 | M2 |
| R-ROUT-04 | Plain text with no `@project` is routed to a project by the rig's router (local or cloud model, the user's choice) and then to that project's orchestrator. With no model configured it goes to the focused project. The chosen project is shown before or as the text is sent, and can be corrected. | Verified with and without a model. | D-023, D-062 | M4 |
| R-ROUT-05 | Offline, router commands that need the network are queued, counted and sent in order when the connection returns. | Verified. | design: 03 §9 | M2 |

## 7. Approvals

| ID | Requirement | Accepted when | Src | M |
|---|---|---|---|---|
| R-APPR-01 | A permission prompt in a supported CLI appears as an approval in Panel 4 with agent, project, exact command and where it would run. Answering in either place answers both. | Verified per supported CLI. | P, D-070 | M2 |
| R-APPR-02 | A CLI without hooks shows "Answer in the terminal", which opens its pane. | Verified with one such CLI. | D-070 | M2 |
| R-APPR-03 | Approve All lists every command and needs a confirmation with Cancel as the default button. | Verified. | design: 03 §8 | M2 |
| R-APPR-04 | Approvals are not undoable; the interface never suggests they are. | No Undo offered after a decision. | design: 03 §0.5 | M2 |
| R-APPR-05 | "Always allow in this project" saves a rule from an approval. Rules match a command pattern, belong to one project, do not expire, and are listed and removable in Settings. | A matching request is approved without a card and is recorded in the Event Bus as approved by rule. | D-071 | M3 |
| R-APPR-06 | Commands on the never-auto list always ask, whatever the rules say. | A rule that would match a listed command does not apply; the card says why. | D-072, OQ-18 | M3 |
| R-APPR-07 | Stop everything interrupts all agents of a project, or of all projects, after a confirmation that lists them. Agents stay and can continue. | Verified with 5 agents. | D-073 | M3 |

## 8. Functions and providers

| ID | Requirement | Accepted when | Src | M |
|---|---|---|---|---|
| R-FUNC-01 | A function has a name, a description, an ordered list of providers and attached skills. Nine ship by default; users can add, edit and remove their own. | Create a function, bind two providers, dispatch with it. | D-030, D-038 | M3 |
| R-FUNC-02 | A provider is `cli`, `service` or `local`, with auth, model name, and effort or free-form options. | One of each kind can be configured and used. | D-021, D-035 | M3 |
| R-FUNC-03 | Functions are set per project, with "use for all projects". | A project override wins; removing it returns to the shared setting. | D-031 | M3 |
| R-FUNC-04 | Keys are stored only in the system credential store and never appear in files, logs, events, history or error messages. | Search of all stores and logs for a test key finds nothing. | D-034 | M3 |
| R-FUNC-05 | Fallback: automatic on error, rate limit and timeout; asks at a budget; on quality only when enabled. Never runs alongside the primary. The switch is shown in the Event Bus and on the node. | Forced failures of each kind behave as stated. | D-032, D-060 | M3 (errors), M5 (budget) |
| R-FUNC-06 | A function with no usable provider is shown as "not set up" wherever it can be chosen, with a way to set it up. It never fails silently. | `imageengine` ships unbound and shows this. | D-037 | M3 |
| R-FUNC-07 | Skills are folders of instructions, per user and per project, attached to functions and delivered to each provider in the form it reads. | A skill attached to `executor` is visible to two different CLIs. | D-036 | M3 |
| R-FUNC-08 | Agents can call functions as tools offered by Talos. | An agent in a supported CLI calls a `service` function and receives the result. | D-022, OQ-11 | M3 |
| R-FUNC-09 | The setup check lists each known CLI and local model: installed or not, version, signed in or not, and what to do next. It runs on first launch and on demand. | Remove a CLI from PATH; the check reports it and Spawn explains instead of failing. | A9 | M3 |

## 9. Context orchestration

| ID | Requirement | Accepted when | Src | M |
|---|---|---|---|---|
| R-CTX-01 | When work moves to another agent or falls back, the next agent receives a brief: task, decisions made, files touched, where the changes are, what is still open. Never the transcript. | Force a fallback mid-task; inspect the brief. | D-050, D-052 | M4 |
| R-CTX-02 | Project memory lives in the repository, is committed, and is given to every agent of the project. | A fact added to it reaches a newly spawned agent. | D-050, D-051 | M4 |
| R-CTX-03 | The user can open what an agent was given and edit a brief before it is sent. | Verified. | D-054 | M4 |
| R-CTX-04 | Files are passed by path, not pasted. | Briefs contain paths only. | D-060 | M4 |
| R-CTX-05 | The summary comes from the outgoing agent when it can answer, otherwise from `summarizer`. | Both paths verified. | D-053 | M4 |

## 10. Lean rig

| ID | Requirement | Accepted when | Src | M |
|---|---|---|---|---|
| R-LEAN-01 | Talos records the tokens it spends itself, separately from agents' tokens, and shows the ratio. It warns above 5%. | Meter visible in rig telemetry; warning fires in a test. | D-060, D-063 | M4 |
| R-LEAN-02 | Status, event text, rule matching, conflict detection and explicit routing use no model. | Meter stays at zero through a scripted session using only those. | D-060 | M4 |
| R-LEAN-03 | Housekeeping uses a local model when one is available; otherwise it is skipped, unless the user allows a cloud provider for it. | All three cases verified. | D-060, D-064 | M4 |
| R-LEAN-04 | Talos uses local models already on the machine and downloads none. | No download code in v1. | D-061 | M4 |
| R-LEAN-05 | Auditors receive the diff, not the repository. | Inspect an auditor's brief. | D-060 | M4 |

## 11. Review, Git and worktrees

| ID | Requirement | Accepted when | Src | M |
|---|---|---|---|---|
| R-REV-01 | A review pane shows an agent's changes: changed files and a read-only diff. | Matches the approved design. | D-080 | M4 |
| R-REV-02 | Selecting text in the diff offers "Send comment to agent"; the comment arrives with file and line. | Verified. | D-080 | M4 |
| R-REV-03 | Each project has a test command; Talos runs it on request and shows pass or fail with output. | Verified. | D-084 | M4 |
| R-GIT-01 | Spawning an agent creates a worktree under the project's `wt/` folder on branch `talos/<agent-name>`. | Verified; names are made safe for Git. | D-081 | M4 |
| R-GIT-02 | Accepted work lands by local merge or pull request (GitHub via `gh`). | Both verified. | D-082 | M4 |
| R-GIT-03 | After merge, Talos offers to remove the worktree and branch; nothing is removed without confirmation. | Verified. | D-081 | M4 |
| R-GIT-04 | Talos warns when two agents in a project have changed the same file, and holds the second merge until the first is merged or abandoned. | Verified. | D-083, OQ-03 | M5 |

## 12. Cost, history, projects

| ID | Requirement | Accepted when | Src | M |
|---|---|---|---|---|
| R-COST-01 | Rig telemetry shows tokens, context use and cost per agent and per project. Without a reported price it shows tokens marked "no price". | Verified with one priced and one unpriced provider. | D-093, D-101 | M5 |
| R-COST-02 | A budget per project warns at 80% and asks at 100%. Agents are never stopped without asking. | Verified. | D-094 | M5 |
| R-HIST-01 | Terminal output and prompts of sessions are stored locally for 30 days and can be turned off per project. | Turning it off stops writing and offers to delete what exists. | D-090 | M5 |
| R-HIST-02 | History can be searched and reread after a session ends. | Search finds text from an ended session. | A5 | M5 |
| R-HIST-03 | Resume uses the CLI's own resume, otherwise starts a session from a summary. | Both verified. | D-095 | M5 |
| R-PROJ-01 | Add Project uses the system folder picker and refuses a folder that is not a Git repository, or is already a project, with a clear message. | Verified. | D-007 | M1 |
| R-PROJ-02 | Archive hides a project and ends its sessions after confirmation; nothing on disk is deleted; it can be restored. | Verified. | D-011 | M5 |
| R-PROJ-03 | Projects belong to a workspace; Panel 1 groups by workspace; the scope card can count a workspace. | Verified. | D-010, OQ-05 | M0 (model), M5 (interface) |

## 13. Privacy and security

| ID | Requirement | Accepted when | Src | M |
|---|---|---|---|---|
| R-PRIV-01 | Logs never contain terminal content, prompts, commands, file contents or keys. | Automated test greps logs after a scripted session. | OQ-17 | M1 |
| R-PRIV-02 | Nothing leaves the machine except: calls to providers the user configured, update checks, a crash report the user chooses to send, and telemetry only as OQ-02 allows. | Network capture during a scripted session shows only those. | D-091, D-092 | M3 |
| R-PRIV-03 | Settings ▸ Privacy states exactly what is stored and what is sent, in the words of D-091. | Text matches. | D-091 | M3 |
| R-SEC-01 | Every permission the app asks the system for explains why at the moment it is needed. | Folder access and notifications verified. | design: 03 §11–12 | M2 |
| R-SEC-02 | A harness cannot make Talos approve its own request: rules are created only by the user in the app. | No hook or tool call can add a rule. | D-071 | M3 |

## 14. Accessibility and performance

| ID | Requirement | Accepted when | Src | M |
|---|---|---|---|---|
| R-A11Y-01 | WCAG 2.2 AA: text contrast at least 4.5:1, non-text 3:1, in light, dark and increased contrast. | Token pairs pass; spot checks in the app. | D-104 | every UI task |
| R-A11Y-02 | Everything works from the keyboard, with visible focus and a logical order. Collections are one Tab stop with arrow keys inside. | Keyboard-only walkthrough of the task's screens. | D-104 | every UI task |
| R-A11Y-03 | Every control has a correct role and name; changes are announced. | VoiceOver walkthrough. | D-104 | every UI task |
| R-A11Y-04 | Every drag has a keyboard or menu equivalent with the same result. Targets are at least 24 × 24 points. | Verified. | D-104 | every UI task |
| R-A11Y-05 | Colour is never the only signal. | Greyscale check. | D-104 | every UI task |
| R-PERF-01 | A performance data set (24 projects, 60 sessions, 20,000 events, 120 cards) exists as a fixture and is used by the checks. | Fixture in the repository. | D-105 | M0 |
| R-PERF-02 | 60 frames per second while scrolling lists, resizing panes and moving in the graph, with the data set loaded. Heavy views load when first shown. The main thread is never blocked by core calls. | Measured on the reference machine. | D-105 | M2 |
