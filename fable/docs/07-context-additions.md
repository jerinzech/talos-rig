# Talos — Context additions and open questions

Status: recorded on 29 December 2026. **Nothing in this document is designed or built.** The prototype and the Step 1–6 documents are unchanged. This file extends the context package with what you agreed to add, lists the contradictions and gaps I found, and holds the questions to settle before I write the context files for the real project.

How to answer: write in `08-answer-sheet.md`, which repeats every question with an answer slot. "default" accepts the default shown.

---

## 1. Features added to the context (agreed, not designed)

| # | Feature | What was agreed |
|---|---|---|
| A1 | Review of agent work | See what an agent changed (diff, changed files, test results) before accepting it. |
| A2 | Approval rules | "Always allow this command in this project" instead of one request at a time or Approve All. |
| A3 | Worktree and branch handling | Pick or create a worktree when spawning; merge, pull request and cleanup afterwards. |
| A4 | Cost and limits | Cost, a budget per project, a warning before a limit. |
| A5 | History and search | Search a session's output after it ends, reread it, resume it. |
| A6 | Conflict warnings | Tell the user when two agents edit the same files. |
| A7 | Stop everything | One action to pause or interrupt all agents in a project. |
| A8 | Function presets | See section 2. |
| A9 | Harness setup check | Show which agent tools are installed and signed in before a spawn fails. |
| A10 | Remove or archive a project | Agreed as a feature; behaviour still open. |
| A11 | Context orchestration | See section 3. |
| A12 | Lean rig | See section 4. |

## 2. Function presets (A8), as you described them

Your words: presets based on functionality. Use a "service" for a "function" using an "api key". Example: `imageengine` uses Midjourney for image generation, with "apikey/alt auth", "model name" and "effort". `imageengine-fallback` uses agy/Gemini for image generation with the same fields. The same for planning, executors, auditors, design, refactor, security, testing, and others. The user can attach specific skills to these functions.

My reading, to confirm (question Q6):

```
Function  (a named job: imageengine, planner, executor, auditor, design, refactor, security, testing, …)
  ├─ providers, in order   first = primary, the rest = fallbacks
  │     each: service · auth (API key or other sign-in) · model name · effort
  └─ skills                attached by the user
```

Two facts I checked because they change this design:

- **Midjourney has no public API.** Its guidelines say it "does not provide an API" apart from rare exceptions it grants, and its terms prohibit automated access; the only official steps are an Enterprise API application form (July 2025) and an invite-only MCP test (October 2026). Sources (third-party write-ups quoting Midjourney's guidelines): https://frameport.ai/blog/does-midjourney-have-an-api and https://genmagic.co/blog/midjourney-api. So `imageengine → Midjourney + API key` cannot be built on an official route today. See flaw F6.
- **`agy` is the Google Antigravity command-line agent**, not an API. It is a terminal agent like Claude Code; it takes `--model <name> --effort <level>`, can run one prompt without its interface (`agy -p`), and signs in with a Google account. Source: https://antigravity.google/docs/cheatsheet/ and https://antigravity.google/docs/cli/reference/. So your two examples are different kinds of provider: one is a web service called with a key, the other is a harness CLI. A function must be able to point at either. See Q2.

## 3. Context orchestration (A11), as I understood it

Because a function can fall back to another provider, and because many agents work on one project, something has to decide what each agent is told: when work moves from one agent to its fallback, the next one needs to know the task, what was done and what is left, without being handed everything. That "something" is context orchestration. What exactly it does is question Q17.

## 4. Lean rig (A12): my proposal, since you left it to me

Goal in your words: the features above must not make Talos burn tokens; the rig must be lean and clean without losing functionality, using on-device or local models where it helps.

Proposed rules (to confirm, Q22–Q26):

1. **Talos's own token use is measured and shown separately from the agents' work**, so "lean" can be checked rather than claimed.
2. **No model call where code will do.** Routing `@project` and `/commands`, reading agent status, event text, conflict detection (file lists) and approval-rule matching are plain code.
3. **Housekeeping goes to a small local model**: handoff summaries, event digests, card titles, sorting approval requests by risk. If no local model is available, the step is skipped or the user picks a cheap provider for it. It is never silently sent to an expensive model.
4. **Handoffs carry a brief, not a transcript**: the task, decisions made, files touched, where the diff is, what is still open. Files are passed by path, not pasted.
5. **Fallback runs only on defined triggers** (Q8), never in parallel with the primary.
6. **Auditors read the diff, not the repository.**

Local model options to assess:

- On a Mac, Apple's Foundation Models framework gives apps an on-device model on macOS 26 and later, suited to summarization and extraction, with a 4K–8K token context window and only on Macs that support Apple Intelligence. Source: https://developer.apple.com/documentation/foundationmodels and https://developer.apple.com/documentation/foundationmodels/detecting-available-apple-foundation-models. That window is enough for short summaries and not for coding work.
- A local model server the user already runs, reached through a local endpoint. This works on all three platforms but needs the user to install something (Q23).

---

## 5. Flaws: places where the context contradicts itself

| # | Flaw | Why it matters |
|---|---|---|
| F1 | The package says macOS only with SwiftUI. Your correction says native on macOS, Windows (WinUI 3) and Linux. | Decides the architecture and the roadmap: one Rust core with three native apps, or macOS first. |
| F2 | The package says harnesses are native CLIs that Talos only hosts. Function presets with API keys mean Talos itself calls services. | Decides whether the rig is a host for CLIs, an agent runtime of its own, or both. Most other answers depend on it. |
| F3 | Privacy defaults say prompts and commands are never logged and nothing leaves the machine. History and search (A5), cost tracking (A4) and API providers (A8) all store or send exactly that. | The Privacy text in Settings and the first-run promise must change, and storage needs rules. |
| F4 | The scope card has User / Org / Project, but cloud sync and collaboration are out of scope. | "Org" has nothing to count. |
| F5 | "Billing" is out of scope; cost and budgets (A4) are now in. | Needs a line between "Talos charging users" (out) and "showing what providers cost" (in). |
| F6 | The Midjourney example has no official API to call (section 2). | The example provider must change, or the risk accepted. |
| F7 | Approvals (Panel 4) and approval rules (A2) assume Talos can read and answer every CLI's permission prompt. | If a CLI cannot be answered from outside, both features fail for it. |
| F8 | "Lean" conflicts with auditors, fallbacks and context orchestration, each of which adds model calls. | Needs a budget rule, or lean stays a wish. |
| F9 | `Session.driver` is a fixed list (`claude-code`, `codex-cli`, `rig-local`, `ghostty`). Presets need drivers and services to be data the user can add. | The data model must change before the core is written. |
| F10 | Board tags (Future Plan, Feature, Infra, Test, Security) and functions (planning, security, testing, …) are two overlapping ways of naming kinds of work. | One should drive the other, or agents and cards will disagree. |
| F11 | The package lists "real PTY, libghostty, LLM" as out of scope. That was for the prototype; the context files are for the real build. | Each must be put back in scope with an owner and a milestone. |

---

## 6. Questions

### A. What the rig is

**Q1.** (F2) Does Talos itself call model and service APIs, or does it only start and supervise CLIs such as Claude Code, Codex and agy? Or both?
Default: both. CLIs do the coding; the rig makes direct calls only for functions with no CLI (for example image generation) and for housekeeping.

**Q2.** Can a function's provider be either kind: a harness CLI (agy, Claude Code) or a web service called with a key?
Default: yes, with a `kind` field on each provider.

**Q3.** How does an agent use a function such as `imageengine`: as a tool Talos offers to every harness (for example through MCP), as a command the agent runs (`talos call imageengine …`), or only by the user and the orchestrator?
Default: a tool offered to harnesses, plus the router for the user.

**Q4.** What is a Project Orchestrator in practice: an agent with a model of its own (which function runs it?), or code that routes messages to agents? Who answers when I type plain text in the router?
Default: an agent, run by the `planner` function.

**Q5.** What does the `rig-local` driver run today, and what should it become?
Default: unknown; needs your answer.

### B. Function presets

**Q6.** Is my reading in section 2 right: a function has an ordered list of providers (first is primary, the rest are fallbacks) and a set of attached skills?
Default: yes.

**Q7.** Are functions set once for the user, per project, or both with the project overriding?
Default: both, project overrides.

**Q8.** What triggers a fallback: an error, a rate limit, a timeout, a budget reached, an auditor rejecting the result? Automatic, or ask first?
Default: automatic on error, rate limit and timeout; ask on budget; never on quality alone.

**Q9.** What does "alt auth" cover: sign-in through the vendor's own CLI, a subscription login, an environment variable, cloud credentials? Which must v1 support?
Default: API key and the vendor CLI's own sign-in.

**Q10.** Where are keys kept?
Default: only in the system's credential store (Keychain, Windows Credential Manager, Secret Service). Never in project files, logs or events.

**Q11.** "Effort" exists only for some models. What is shown for services without it (image generation), and are other settings needed (size, quality, temperature)?
Default: effort shown only where supported; a free-form "options" field for the rest.

**Q12.** What is a "skill" here: a folder with instructions (the format Claude Code and agy use), an MCP server, a prompt file, or all three? Where are skills stored, and how do they reach a harness that has its own format?
Default: instruction folders, stored per user and per project, copied or linked into each harness's own location.

**Q13.** (F6) Midjourney has no official API. Use another image service as the example, or accept an unofficial relay and its risk?
Default: another service with an official API; you name it.

**Q14.** Which functions ship by default, and can the user add their own? Your list: imageengine, planning, executors, auditors, design, refactor, security, testing. Candidates to add: research, documentation, review, summarizer (housekeeping).
Default: your eight plus `summarizer`; user-defined functions allowed.

**Q15.** (F10) Do functions and board tags become one list, so a "Security" card is dispatched to the `security` function by default?
Default: yes; tags stay as labels, the function is chosen from the tag and can be changed in the Spawn dialog.

**Q16.** Does an agent on the graph show its function (a "security" node), and can one function run several agents at once?
Default: yes to both.

### C. Context orchestration

**Q17.** Which of these should it do, in order of importance: (a) hand a short brief to the next agent when work moves or falls back, (b) keep a shared project memory all agents read, (c) decide which files and documents each agent is given, (d) trim or summarize an agent's context when it fills up?
Default: a, then b, then c; d is left to each CLI.

**Q18.** Where does shared context live: in the repository (AGENTS.md, docs), in Talos's own store outside it, or both? Is it committed to Git?
Default: project knowledge in the repository and committed; per-task briefs in Talos's store.

**Q19.** On a fallback in the middle of a task, what carries over: the full transcript, a summary, the changes so far, the board card?
Default: card + summary + the changes so far; never the full transcript.

**Q20.** Who writes the summary: a local model, the outgoing agent, or a cheap provider?
Default: the outgoing agent if it can still answer; otherwise the `summarizer` function.

**Q21.** Can the user see, and edit, what an agent was given?
Default: see, yes; edit before sending, yes.

### D. Lean rig and local models

**Q22.** Which machines must Talos run well on (minimum memory, Apple silicon only)?
Default: Apple silicon, 16 GB.

**Q23.** May Talos download a local model itself (several GB), or only use what is already there (the system's on-device model, a local server the user runs)?
Default: only what is already there; no download in v1.

**Q24.** What may a local model do: housekeeping only (summaries, digests, titles, sorting approvals), or real work as a provider too?
Default: housekeeping by default; usable as a provider if the user chooses it.

**Q25.** (F8) Is there a target for Talos's own overhead (for example, at most 5% of the tokens the agents use), and hard caps per project or per day?
Default: show it; warn above 5%; no hard cap in v1.

**Q26.** If no local model is available, may housekeeping go to a cloud provider?
Default: only if the user turns it on; otherwise those steps are skipped.

### E. Approvals and safety

**Q27.** (F7) How does Talos read and answer a CLI's permission prompt: the CLI's own hooks, reading the screen, or both? Which CLIs are supported in v1?
Default: hooks only; a CLI without them gets "Answer in the terminal".

**Q28.** What does an approval rule match (exact command, a pattern, a kind of tool, a path), at what scope (agent, project, everywhere), and does it expire?
Default: command pattern, per project, no expiry, listed and removable in Settings.

**Q29.** Are some commands never auto-approved (force push, deleting outside the project, reading credentials)? Does Talos sandbox agents itself, or rely on each CLI's sandbox?
Default: a fixed never-auto list; rely on each CLI's sandbox.

**Q30.** "Stop everything": interrupt (the agent stays, like Ctrl+C), pause, or end the sessions? Per project and for all projects?
Default: interrupt, per project and global, with a confirmation that lists the agents.

### F. Review, Git and worktrees

**Q31.** Is the diff view part of Talos, or does Talos open an external tool? Can the user send comments back to the agent from it?
Default: built in, read-only diff with "send comment to agent".

**Q32.** One worktree per agent by default? Where are they created, how are branches named, when are they cleaned up?
Default: yes; under the project's `wt/` folder; `talos/<agent-name>`; cleaned up after merge, on confirmation.

**Q33.** How does accepted work land: a local merge, a pull request, or both? Which hosts?
Default: both; GitHub through the `gh` CLI.

**Q34.** Conflict warnings: warn only, or block the second agent?
Default: warn only.

**Q35.** Test results in review: does Talos run the tests (it would need the command per project), or show what the agent reports?
Default: a test command per project, run by Talos on request.

**Q36.** Must a project be a Git repository?
Default: yes.

### G. Sessions, history and cost

**Q37.** Do sessions keep running when the window closes or the app quits (a background service)?
Default: yes.

**Q38.** (F3) History needs terminal output and prompts to be stored. Where, for how long, and can it be turned off per project? What is the new privacy promise?
Default: stored locally only, 30 days, off per project; promise becomes "stored on this machine, sent only to the providers you configure".

**Q39.** (F5) Where do prices come from: a table the user can edit, the providers' own usage reports, what each CLI reports? What is shown for a subscription with no per-token price?
Default: what each CLI or provider reports; otherwise tokens only, marked "no price".

**Q40.** At a budget limit: warn, or stop the agents?
Default: warn at 80%, ask at 100%; never stop without asking.

**Q41.** Resume: use each CLI's own resume, or start a new session from a summary?
Default: the CLI's own where it exists; otherwise from a summary.

**Q42.** Does anything else leave the machine: telemetry, crash reports, update checks?
Default: update checks only.

### H. Platform and scope

**Q43.** (F1) Is v1 macOS only with Windows and Linux later, or all three together? One Rust core with three native apps?
Default: macOS first; one core, three native apps; Windows and Linux on the roadmap.

**Q44.** Minimum OS versions? Liquid Glass and the on-device model both need macOS 26.
Default: macOS 26.

**Q45.** How is Talos distributed (direct download, Homebrew, Mac App Store), and is it sandboxed? How does it update?
Default: direct download, not sandboxed, built-in updater.

**Q46.** Ghostty: is libghostty ready to embed on every target platform, and what is the fallback where it is not?
Default: needs checking per platform before the roadmap is fixed.

**Q47.** (F4) What does "Org" mean without cloud or collaboration? Remove it from v1?
Default: remove; keep User and Project.

**Q48.** Are Event Bus and Approvals & Rig Telemetry the final roles of Panels 3 and 4? Where do the new features live (review, cost, functions, history): new panes, Settings, or the panels?
Default: panels stay; review and history are panes; functions and budgets are in Settings; cost joins rig telemetry. To be designed after your graph corrections.

**Q49.** Removing or archiving a project: what happens to its running sessions, worktrees, history and cards?
Default: archive hides it and ends sessions after confirmation; nothing on disk is deleted.

**Q50.** English only for v1?
Default: yes; strings stay externalized.

**Q51.** Is Talos open source, and under which licence? It affects which dependencies are allowed.
Default: unknown; needs your answer.

### I. The work itself (needed to write the context files)

**Q52.** Which agents will build Talos (Claude Code, Codex, agy, others)? It decides the entry files I write (AGENTS.md, CLAUDE.md).
Default: AGENTS.md as the single source, with a short CLAUDE.md pointing to it.

**Q53.** The real repository: where is it, what is in it now, and what conventions exist (docs folder, issue tracker, CI, branch rules)?
Default: unknown; needs your answer.

**Q54.** Where should to-dos live: Markdown files in the repository, GitHub issues, or both?
Default: Markdown task files in the repository, one per task.

**Q55.** Which of A1–A12 are in v1, and in what order? Is there a date?
Default: v1 = the original package + A2, A7, A8, A9; then A1, A3, A11, A12; then A4, A5, A6, A10. No date.

**Q56.** Who reviews an agent's work on Talos itself: you, an auditor agent, CI? Which checks are required to call a task done (tests, lint, accessibility)?
Default: an auditor agent first, then you; tests and lint required.

**Q57.** Does the HTML prototype go into the real repository as the design reference, or only the tokens, the handoff and the screen specification?
Default: the whole `fable/` folder, as `design/`.

**Q58.** Your graph corrections (functionality, UX, animations, accessibility): do we settle them before I write the context files? The design documents would otherwise go to the agents with known errors.
Default: yes, corrections first.

---

## 7. How the context files reach the real project

1. You answer the questions above; we resolve F1–F11.
2. We settle the graph corrections, or you tell me to mark that section "under revision".
3. I write one folder here, `talos-context/`, and nothing else. It will contain:

| File | What it is for |
|---|---|
| `AGENTS.md` | The entry point every agent reads first: what Talos is, the rules, the order to read the rest. |
| `docs/PRODUCT.md` | Purpose, users, features, what is out of scope. |
| `docs/REQUIREMENTS.md` | Numbered requirements with acceptance criteria, including robustness and accessibility. |
| `docs/ARCHITECTURE.md` | The core, the apps, data models, how functions, context and approvals work. |
| `docs/ROADMAP.md` | Milestones in order, with what each one delivers. |
| `docs/tasks/` | One file per to-do: goal, files, steps, how to verify, what it depends on. |
| `docs/DECISIONS.md` | Every decision from these questions, with its reason. |
| `docs/REVIEW.md` | What a reviewer checks before a task counts as done. |
| `docs/OPEN-QUESTIONS.md` | Whatever is still undecided, with the default in force. |
| `docs/GLOSSARY.md` | The words Talos uses (rig, harness, function, orchestrator, pane). |
| `design/` | Tokens, the handoff, the screen specification and the prototype. |

4. You review the folder here. Nothing touches the real project until you say so.
5. You move it with one command (I will give the exact line once I know the real path), or you give me the real path and I write it there on a new branch, touching no code.
6. In the real project, you tell each agent one thing: "Read AGENTS.md and take the next task in docs/tasks."
