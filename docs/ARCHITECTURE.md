# Architecture

How Talos is put together. Every statement carries one of three marks:

- **Decided** — follows from `DECISIONS.md`. Do not change without the owner.
- **Proposed** — the recommended design. An agent may improve it, but must record the change as a decision note in the task's report and get it reviewed.
- **Open** — not known. A spike task settles it; do not guess.

Nothing here has been built. The repository held only scaffolding when this was written (OQ-14).

## 1. The parts

```
┌──────────────────────── App (one per platform, native UI) ────────────────────────┐
│ panels · graph · pane strip · board · router · settings      terminal views (Ghostty) │
└───────────────▲───────────────────────────────────────────────────▲───────────────┘
                │ core interface (requests, events)                   │ terminal bytes
┌───────────────┴───────────────────────────────────────────────────┴───────────────┐
│                       talos-rig-core (Rust, background process)                      │
│ projects · sessions/PTY · events · approvals · functions · router · context · git   │
│ board · history · usage · setup check · storage · credentials                        │
└───────▲──────────────────────▲────────────────────────▲───────────────────────────┘
        │ PTY + hooks          │ HTTPS with a key        │ local endpoint
   harness CLIs and shells   web services           local models
   (provider kind: cli)      (kind: service)        (kind: local)
```

- **Decided:** one Rust core, three native apps, macOS first (D-002). The core outlives the window (D-008). The apps hold no orchestration logic (R-PLAT-01).
- **Decided:** terminals are Ghostty; Talos draws only the pane header (D-005).
- **Open:** how the app's Ghostty view attaches to a PTY that the core owns (OQ-12, T-004). This decides the right-hand arrow in the diagram.

## 2. Repository layout

The repository is `jerinzech/talos-rig` on GitHub (public, default branch `master`); the local checkout used by T-001 is `~/Developer/talos-rig`. Checked by T-001, it contains:

```
Cargo.toml                workspace, resolver 3, one member
Cargo.lock
crates/talos-rig-core/    edition 2024, no dependencies; src/lib.rs is the `cargo new --lib` stub
apps/TalosMac/            default SwiftUI template (MyApp.swift, ContentView.swift, Assets.xcassets);
                          Xcode 27 project file TalosMac.xcodeproj/project.xcproj, one scheme `TalosMac`
fixtures/workspace/       empty
.gitignore                /target/, .DS_Store, xcuserdata/, *.xcuserstate
AGENTS.md, docs/, design/ added by T-001 from this context
```

Not present: README, licence, CI, scripts, `crates/talos-rig-cli`, other agent files, branch protection or rulesets.

**Proposed** additions:

```
AGENTS.md                 entry point for agents
docs/                     these documents and docs/tasks/
design/                   prototype, tokens, handoff, screen specification, QA tools
crates/talos-rig-core/    the core (modules in section 3)
crates/talos-rig-cli/     thin command-line client of the core, for tests and scripts
apps/TalosMac/            macOS app
apps/TalosWin/            Windows app (M6)
apps/TalosLinux/          Linux app (M7)
fixtures/                 test repositories, the performance data set, fake harness scripts
```

Everything in this block except `AGENTS.md`, `docs/`, `design/`, `crates/talos-rig-core/`, `apps/TalosMac/` and `fixtures/` is still to be created by later tasks.

## 3. Core modules

**Proposed** module boundaries inside `talos-rig-core`. Each is a Rust module with a narrow public surface; split into crates only when build times or reuse demand it.

| Module | Owns |
|---|---|
| `store` | Persistent data, migrations, the layout state |
| `projects` | Workspaces, projects, Git checks, archive |
| `sessions` | PTYs, process lifecycle, resize, exit and restart, attach and detach |
| `events` | The typed event bus: publish, subscribe, backfill |
| `harness` | One adapter per supported CLI: start arguments, hooks, status, sub-agents, resume |
| `approvals` | Requests from hooks, answers back, rules, the never-auto list |
| `functions` | Functions, providers, bindings per project, fallback, skills |
| `tools` | The tool server that offers functions to harnesses |
| `router` | Parsing `@`, `/`, `!`; choosing a project; delivery to an orchestrator |
| `context` | Briefs, project memory, what each agent was given |
| `git` | Worktrees, branches, diff, merge, pull requests through `gh`, changed-file tracking |
| `board` | Cards, columns, dispatch links |
| `history` | Stored terminal output and prompts, search, expiry |
| `usage` | Tokens, context, cost, budgets, Talos's own overhead |
| `setup` | Which CLIs and local models are installed and signed in |
| `secrets` | The system credential store; nothing else touches keys |
| `api` | The interface the apps and the CLI client use |

## 4. Core interface

- **Decided:** every app uses the same interface (R-PLAT-01); the core is a separate process (D-008).
- **Proposed:** a local socket (Unix domain socket on macOS and Linux, named pipe on Windows) carrying versioned request/response messages and an event stream. The first message is a version handshake; an app refuses a core it does not understand and says so. Access is limited to the current user.
- **Proposed:** the interface is defined once in a schema file in the repository and the Swift, C# and Linux bindings are generated or checked against it, so three apps cannot drift.
- **Open:** message encoding and the binding approach for Swift. T-006 chooses and records it.
- Events are the single source of truth for the apps: an app renders state it received, sends an action, and updates when the event comes back. Optimistic display is allowed where the design asks for it, with rollback when the core rejects the action.

## 5. Data model

Fields from the original package are unmarked; **+** marks additions required by the decisions. Types are indicative.

```
Workspace +      { id, name }
Project          { id, name, repo, branch, cwd, status: focused|background|inactive,
                   + workspaceId, + archived, + testCommand, + historyEnabled }
Session          { id, projectId, parentId?, kind: harness|terminal, name, tty,
                   status: starting|running|waiting|idle|error|exited|unknown,
                   streaming, tokens, ctxPct,
                   + functionId?, + providerId?, + worktree, + branch, + exitCode?, + cost? }
Provider +       { id, kind: cli|service|local, name, authRef?, model?, effort?, options{} ,
                   capabilities[] }
Function +       { id, name, description, builtin, skills[] }
FunctionBinding +{ functionId, scope: all|projectId, providers[] (ordered),
                   qualityFallback: bool }
Skill +          { id, name, scope: user|projectId, path }
ApprovalRequest  { id, projectId, sessionId, command, cwd, createdAt,
                   status: pending|approved|denied, + decidedBy: user|rule, + ruleId? }
ApprovalRule +   { id, projectId, pattern, createdAt }
KanbanTask       { id, projectId, column: future|in_progress|review|done, tag, title,
                   description, order, agentId?, + functionId? }
Brief +          { id, taskId?, fromSessionId?, toSessionId, text, files[], diffRef?,
                   createdAt, editedByUser }
EventBusItem     { id, projectId, sessionId?, timestamp, message, + kind }
UsageRecord +    { sessionId?, source: agent|talos, tokensIn, tokensOut, cost?, at }
Budget +         { projectId, limit, period }
MuxLayoutState   { openPaneIds, paneWidths, graphSlimWidth, panelCollapsed{p1..p4},
                   railCollapsed{left,right}, scopeMode: all|workspace|project }
```

Notes:

- `Session.driver` in the package was a fixed list. It is replaced by `providerId` (D-021): drivers are data the user can add.
- The package's status value `ghostty` becomes `kind: terminal`; `starting`, `exited` and `unknown` are real states (the design needs them).
- `EventBusItem.kind` is added so events can be filtered and so "approved by rule", "fallback" and "conflict" are distinguishable.
- The package also listed `transcript[]`, `shellLog[]` and `rawPty` on `Session`. Terminal content now belongs to `history` (D-090), not to the session record.
- **Proposed** storage: one embedded database file per user in the platform's application-support folder, plus the credential store for secrets. History is stored separately so it can expire and be switched off per project.

## 6. Functions and providers

**Decided:** D-030 to D-040.

How defaults are created, in answer to the owner's question ("how would you create a tool or service based functionality/role defaults?"). **Proposed:**

1. **A function is a contract, not a vendor.** Each built-in function is described by what it takes, what it returns and which capabilities it needs. Example: `executor` needs `edit-code` and `run-commands`; `planner` needs `plan`; `auditor` needs `review-diff`; `imageengine` needs `generate-image`; `summarizer` needs `summarize` and a small context.
2. **A provider declares what it can do.** Each known CLI and service has a small description file: kind, how to start or call it, how it signs in, which models and efforts it accepts, and its capabilities. Adding a provider is adding a description file, plus an adapter when the call shape is new.
3. **Defaults are computed, not hard-coded.** At first run the setup check (R-FUNC-09) finds what is installed and signed in. For each function Talos proposes the installed providers whose capabilities match, in a sensible order, and the user confirms. A fresh install with one CLI gets that CLI for `planner`, `executor`, `auditor`, `refactor`, `security` and `testing`; `summarizer` gets a local model if one is present; `imageengine` stays "not set up" (D-037).
4. **Unbound is a visible state.** A function with no usable provider says so wherever it can be chosen and offers setup (R-FUNC-06).
5. **Three adapter shapes cover most providers:** a CLI started in a PTY (`cli`); an HTTP call with a key (`service`), with one adapter per kind of work such as chat or image generation; and a local endpoint (`local`).
6. **Settings layer:** built-in catalog → the user's setting for all projects → a project's override (D-031).

Facts used here:

- `agy` is a terminal agent that accepts `--model` and `--effort` and can run one prompt without its interface: https://antigravity.google/docs/cheatsheet/
- Midjourney offers no public API (third-party write-ups quoting its guidelines): https://frameport.ai/blog/does-midjourney-have-an-api
- Bonsai (read as PrismML's Ternary Bonsai) runs locally with llama.cpp or MLX and can be served through an OpenAI-compatible local server: https://docs.prismml.com/get-started/introduction

Fallback (**Decided**, D-032, D-060): the core tries providers in order. Error, rate limit and timeout switch automatically; a budget asks first; quality only when enabled (OQ-10). One provider runs at a time. Each switch produces an event, a brief (section 9) and a visible mark on the node.

Tools for agents (**Decided** D-022; mechanism **Proposed**, OQ-11): the core runs a local tool server and registers it with each supported CLI when a session starts, so an agent can call `imageengine` or any `service` function. T-005 verifies this per CLI.

## 7. Routing

**Decided:** D-023, D-060, D-062.

1. Text starting with `/` is a Talos command. Code handles it. No model.
2. Text starting with `!` is a shell command for a named project. Code handles it. No model.
3. Text with `@project` goes to that project's orchestrator. Code handles it. No model.
4. Plain text with no `@project`: the rig's router chooses the project. This is the one routing step a model may do (D-062), which is consistent with lean rule 2 because code cannot infer intent. Order: the user's router provider (local by default, cloud if chosen); with none configured, the focused project. The choice is shown and can be corrected (R-ROUT-04).
5. Delivery: the text is written to the orchestrator's session (D-023).

**Open:** the interface of the owner's `rig-local` engine, which is meant to do steps 4 and 5 (OQ-07).

## 8. Approvals

**Decided:** D-070 to D-073.

- A harness adapter installs the CLI's own hook so that a permission request reaches the core, and the core's answer reaches the CLI. The prompt in the terminal and the card in Panel 4 are two views of one request.
- Order of evaluation for each request: never-auto list (always ask) → rules of the project (approve, record "by rule") → ask the user.
- Rules are created only from the app by the user (R-SEC-02). Nothing a harness sends can create one.
- A CLI without usable hooks produces no cards; its node shows "Answer in the terminal".
- Stop everything sends an interrupt to each harness process and reports which ones acknowledged.
- **Open:** what each CLI's hooks can and cannot do (T-005).

## 9. Context orchestration

**Decided:** D-050 to D-054.

- **Brief:** a short text in fixed sections: Task, Decisions so far, Files touched (paths), Where the changes are (branch or diff reference), Still open. Created when work is dispatched, handed over or falls back. Stored in the core; visible and editable before sending.
- **Project memory:** files in the repository, committed. **Proposed** location: `AGENTS.md` for rules every agent must follow and `docs/memory/` for facts learned during work, because the harness CLIs already read `AGENTS.md` on their own.
- **File selection:** a brief lists paths; the receiving agent reads them itself.
- **Summaries:** asked from the outgoing agent first; otherwise the `summarizer` function (D-053).
- Trimming a full context window stays with each CLI (D-050).

## 10. Lean rig

**Decided:** D-060 to D-064.

- `usage` records every model call the core makes itself with `source: talos`, and every figure an agent reports with `source: agent`. The ratio is the overhead shown in rig telemetry (R-LEAN-01).
- Housekeeping jobs (handoff summaries, event digests, card titles, sorting approvals by risk, routing) go through the `summarizer` or router provider. If that provider is not local and the user has not allowed cloud housekeeping, the job is skipped and the interface shows the plain version (for example the raw command instead of a risk label).
- **Proposed** local options, in order of preference: a local endpoint the user already runs; on macOS, the system's on-device model through Apple's Foundation Models framework, which suits summaries and has a 4K–8K token window (https://developer.apple.com/documentation/foundationmodels/detecting-available-apple-foundation-models).
- No model downloads in v1 (D-061).

## 11. Git, worktrees and review

**Decided:** D-080 to D-084.

- Spawn creates `wt/<agent-name>` on branch `talos/<agent-name>` from the project's current branch.
- **Proposed:** `wt/` is added to the project's local Git excludes, not to its `.gitignore`, so Talos does not change tracked files.
- `git` tracks the set of files each agent's branch has changed (for review and for conflicts).
- Review reads the diff between the agent's branch and its base. Comments go to the agent as text with file and line.
- Landing: local merge, or `gh pr create`. Cleanup after merge, on confirmation.
- Conflicts: see OQ-03 for the default.
- **Proposed:** all Git work shells out to the user's `git` and `gh`, so behaviour matches what the user sees in a terminal.

## 12. History, cost and privacy

**Decided:** D-090 to D-095.

- History is a separate store: terminal output and prompts per session, 30 days, off per project.
- Logs are a different thing and never contain content (OQ-17, R-PRIV-01). **Proposed:** the logging layer accepts only typed fields, so a string of terminal output cannot be logged by mistake.
- Cost comes from what CLIs and providers report; otherwise tokens marked "no price".
- Network use is limited to R-PRIV-02. Telemetry waits for OQ-02.

## 13. The apps

- **Decided:** native UI per platform; the HTML prototype is a reference, not code to port (D-103).
- What to take from `design/`: the token values (colour roles, spacing, type scale, radii, motion), the layout and resize rules, the states, the keyboard model, the wording. `design/prototype/HANDOFF.md` has a native mapping section.
- What not to take: HTML structure, CSS, the simulated title bars, the simulated system dialogs.
- **Proposed:** tokens are exported once from `design/prototype/css/tokens.css` into a neutral file and turned into platform constants by a script, so the three apps share one source.
- macOS: system materials and controls first; custom drawing only for the graph, the pane header and the board cards.

## 14. Accessibility

**Decided:** D-104. The rules in REQUIREMENTS section 14 apply to every interface task. The keyboard model is in `design/prototype/HANDOFF.md` sections 11 and 12: collections are one Tab stop, every drag has an equivalent, destructive buttons are never the default.

## 15. Security

- Keys only in the credential store (D-034); the `secrets` module is the only code that reads them, and it hands them to a provider call without returning them to callers that log.
- No sandboxing by Talos (D-072). The never-auto list and the user's rules are the guardrails; each CLI's own sandbox does the containment.
- The core's socket accepts only the current user.
- The tool server offered to harnesses exposes functions only, never approvals, rules, keys or settings.

## 16. Risks to settle first

| Risk | Settled by |
|---|---|
| An embedded Ghostty view may not attach to a PTY owned by the core | T-004 |
| A CLI's hooks may not allow answering a permission prompt, or reporting status | T-005 |
| A CLI may not accept a tool server automatically | T-005 |
| The owner's `rig-local` engine may already define interfaces that differ from sections 6–7 | T-001 |
| Three native apps drifting apart | Section 4 (one schema), section 13 (one token source) |
| Local model quality too low for routing | T-044 measures before it ships |

## 17. Sources checked while writing this

Instruction files read by the build agents (D-110):

- OpenCode reads `AGENTS.md`: https://opencode.ai/docs/instructions/
- Mistral Vibe reads `AGENTS.md` in trusted folders: https://docs.mistral.ai/vibe/code/cli/agents
- Antigravity (`agy`) reads `AGENTS.md` and `GEMINI.md`, not a repository `CLAUDE.md`: https://antigravity.google/docs/rules/
- pi reads `AGENTS.md` or `CLAUDE.md`: https://docs.earendil.com/pi/latest/configuration
- Perplexity CLI reads `AGENTS.md` on a connected device, not in Cloud, and does not expand `@file` imports: https://github.com/perplexityai/perplexity/blob/main/docs/extend/instruction-files.md

Platform references gathered during design are listed in `design/docs/03-screens-and-flows.md` section 16 and `design/prototype/HANDOFF.md`.
