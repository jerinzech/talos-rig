# Open questions

Things the owner has not decided, or that two decisions disagree on. Each has a **default in force**: build to the default, keep the choice easy to change, and never treat the default as a fact about the product. Only the owner closes a question; when one closes, move it to `DECISIONS.md`.

Agents: if a task depends on a question marked **Blocks**, stop at that point and report. If you find a new gap, add it at the end with the next number.

## Contradictions between decisions

### OQ-01 Blank answers
The answer sheet said "default" accepts a default and "skip" leaves a question open. 37 of 58 questions were left blank.
**Default in force:** blank means the default is accepted (marked [D] in `DECISIONS.md`).
**Blocks:** nothing.

### OQ-02 Telemetry against the privacy promise
D-091 promises that Talos "does not send data to Talos servers". D-092 says update checks only, yet also lists anonymised telemetry (active users, type of device, harness used).
**Default in force:** telemetry is limited to those three fields, is off until the user agrees at first run, and the privacy text names it. Nothing is sent before that choice. No telemetry code is written before this closes.
**Blocks:** T-034 (telemetry part only).

### OQ-03 "The second agent waits" with one worktree per agent
D-081 gives every agent its own worktree, so two agents never edit the same file on disk; they collide when their branches merge. D-083 says the second agent waits until the first finishes editing the file.
**Default in force:** Talos watches which files each agent has changed. When two agents in one project have changed the same file, it warns both in the Event Bus and on the graph, and holds the second agent's merge until the first is merged or abandoned. A live "wait before editing" applies only to agents that share a worktree, and only for CLIs whose hooks can hold a file edit.
**Blocks:** T-053.

### OQ-04 "Default terminal" as the fallback for Ghostty
D-005: where libghostty cannot be embedded, fall back to "the default terminal for now". This can mean a basic terminal view inside the pane, or the operating system's terminal app in its own window.
**Default in force:** a basic terminal view inside the pane, so the pane strip, approvals and history keep working.
**Blocks:** T-061, T-062 (Windows and Linux). Not macOS.

## Gaps in new features

### OQ-05 Workspaces
The owner's words: "workspaces to group projects into a umbrella project/workspace that uses individual project under it may be as feature build and agent graph".
Not specified: whether a project can be in more than one workspace; whether a workspace has its own orchestrator, board or graph; what a "feature build" across projects is; what the scope card shows.
**Default in force:** a workspace is a named group; a project belongs to exactly one; Panel 1 groups projects by workspace; the scope card has All, Workspace and Project. `workspaceId` is in the data model from the start. No workspace-level orchestrator, board or graph is built.
**Blocks:** T-055 beyond grouping.

### OQ-06 Graph revision
D-102 fixes the direction. A design now exists and is built in the prototype: `design/docs/09-graph-revision.md` (graph revision 2). It is **waiting for the owner's approval**. Still for the owner:
1. Which way the tree grows: up from the dock at the bottom, or down from the top.
2. When a project counts as passive: at least one session running, waiting for approval or starting; or any open session.
3. Where an agent's activity comes from: the design assumes the CLI's hooks report each action (T-005 confirms which CLIs have them).
4. Any further corrections to functionality, interaction, animation and accessibility.
**Default in force:** revision 2 as written: the tree grows upward from the dock; passive means running, waiting or starting; activity comes from hooks and a CLI without hooks shows a message instead of a list; motion follows the tokens in `design/` and honours reduced motion.
**Blocks:** T-024 past its design step, until the owner approves revision 2 or corrects it.

### OQ-07 The `rig-local` engine
D-024 describes it. This context does not contain its code, language or interface, and the `crates/talos-rig-core` crate seen during design was an empty stub.
**Default in force:** it becomes the routing and orchestration module of `talos-rig-core`. T-001 looks for existing code in the real repository before anything is written.
**Found by T-001 (2026-12-29):** no `rig-local` code in `jerinzech/talos-rig` (the core crate is still the `cargo new` stub) or in the sibling folder `~/Developer/talos copy`. Its language and interface remain unknown; the owner should say where it lives, or confirm it is to be written inside `talos-rig-core`.
**Blocks:** T-027, T-044.

### OQ-08 Which harness CLIs Talos hosts in v1
Named so far: Claude Code, Codex CLI, `rig-local`, agy. The agents that build Talos (D-110) are a different list.
**Default in force:** first-class support (status, approvals, functions) for Claude Code, Codex CLI, agy and `rig-local`; any other CLI can be added as a provider and runs in a pane without status or approval integration.
**Blocks:** T-005, T-021.

### OQ-09 "Bonsai" models
Read as PrismML's Ternary Bonsai family: open-weight models that run locally with llama.cpp or MLX and can be served through an OpenAI-compatible local server (https://docs.prismml.com/get-started/introduction).
**Default in force:** no Bonsai-specific code. A `local` provider talks to a local endpoint the user already runs; Bonsai is one model that can sit behind it.
**Blocks:** nothing.

### OQ-10 Fallback on quality
D-032 allows it when the user turns it on. Not specified: who judges quality.
**Default in force:** off. When on for a function, a "reject" from the `auditor` function triggers one fallback, at most once per task.
**Blocks:** nothing in v1.

### OQ-11 How functions reach a harness
D-022 says "tools Talos offers to every harness". The assumed mechanism is a local MCP server run by the core. Whether each hosted CLI can be given that server automatically is not verified.
**Default in force:** MCP; verified per CLI in T-005.
**Blocks:** T-033.

### OQ-12 Who owns the PTY
D-008 (sessions survive quitting the app) means the core must own each PTY. D-005 embeds Ghostty in the app. How an embedded Ghostty surface attaches to a PTY owned by another process is not verified.
**Default in force:** none. T-004 answers it before any session code is written.
**Found by T-004 (2026-12-29):** both decisions can hold. Upstream Ghostty surfaces always start their own command in their own PTY (no manual I/O upstream), so the core owns the real PTY and the surface runs an attach client that relays bytes and size. Proven in `spikes/terminal/` and in the real Ghostty 1.4.0 app; relay adds about 0.01 to 0.02 ms. Proposed decision text in `docs/research/terminal-embedding.md`. Also shown with a GhosttyKit surface inside a SwiftUI window (`spikes/terminal/swiftui/`): same shell across app restarts, resize reaches the shell.
**Blocks:** T-011, T-012.

### OQ-13 Orchestrator per project
D-023 allows an agent run by `planner` or an orchestrating harness CLI.
**Default in force:** the `planner` function's primary provider is the orchestrator; no separate setting.
**Blocks:** nothing.

## Missing project facts

### OQ-14 The real repository
Its location, contents, conventions, CI and branch rules were not provided (D-115). The copy used for design held a Cargo workspace with one stub crate (`crates/talos-rig-core`, edition 2024), a default SwiftUI template (`apps/TalosMac`), an empty `fixtures/workspace`, and no README or licence file.
**Default in force:** T-001 reconciles these files with what is really there, before any other task.
**Found by T-001 (2026-12-29):** the repository is `jerinzech/talos-rig` (renamed from `talos` by the owner on 2026-12-29), public, default branch `master`, no branch protection or rulesets, no CI, README or licence. Contents match the design copy; see ARCHITECTURE section 2. Committed `.DS_Store` files were untracked by T-001. Still for the owner: branch rules and whether tasks merge to `master` by pull request.
**Blocks:** everything after T-001.

### OQ-15 Windows and Linux details
Toolkit for Linux (GTK 4 + libadwaita assumed), minimum versions, hardware baseline.
**Default in force:** as assumed; decided when M6 and M7 start.
**Blocks:** T-061, T-062.

### OQ-16 Where workspaces and the graph revision sit in the order
D-112 was written before both existed.
**Default in force:** the graph revision is part of v1 (M2). Workspaces: data model in M0, interface in M5.
**Blocks:** nothing.

### OQ-17 History against "no content in logs"
An earlier accepted assumption says prompts and commands never appear in logs. History (D-090) stores exactly that.
**Default in force:** two separate stores. Logs never contain terminal content, prompts, commands, file contents or keys. History contains terminal output and prompts, is local, expires after 30 days, and can be off per project.
**Blocks:** nothing.

### OQ-18 The never-auto-approve list
D-072 requires one; its contents are not given.
**Default in force:** force pushes; deleting or rewriting Git history; deleting files outside the project folder; reading credential stores or key files; changing permissions or ownership recursively; piping a download into a shell; anything run with elevated rights; publishing packages or releases.
**Blocks:** nothing; the list is data.

### OQ-19 Updater and Homebrew details
D-004 names a built-in updater and Homebrew. Not specified: the update mechanism, signing and notarization setup, and whether the Homebrew cask lives in the project's own tap.
**Default in force:** the project's own tap; mechanism chosen in T-037 and recorded as a decision.
**Blocks:** T-037.

### OQ-20 Names
The app is called Talos; the project `talos-rig`; the crate `talos-rig-core`; the macOS target `TalosMac`.
**Default in force:** keep all four.
**Blocks:** nothing.

### OQ-21 Earlier design questions
23 questions from the design phase are listed in `design/prototype/HANDOFF.md` section 10 (for example a light high-contrast theme, the placeholder logo, shortcut bindings on Windows and Linux). Those not answered by `DECISIONS.md` keep the defaults written there.
**Blocks:** nothing.
