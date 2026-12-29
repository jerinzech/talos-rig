# Talos — Answer sheet

Write your answers in this file, save it, and tell me it is ready. I will read it from `fable/docs/08-answer-sheet.md`.

- Write after each `Answer:`. One line is enough; write more if you need to.
- `default` accepts the default shown.
- `skip` leaves the question open; I will carry it into the open-questions file with its default in force.
- Anything you want to add that no question covers goes in "Anything else" at the end.

The full reasoning behind each item is in `07-context-additions.md`.

---

## 1. Two facts that change your example

**Midjourney has no public API.** Its guidelines say it "does not provide an API" and its terms ban automated access. Sources (third-party write-ups quoting Midjourney's own guidelines): https://frameport.ai/blog/does-midjourney-have-an-api and https://genmagic.co/blog/midjourney-api. An `imageengine` on Midjourney with an API key has no official route today. Your decision is question 13.

**`agy` is a terminal agent, not an API.** It is Google Antigravity's CLI and takes `--model` and `--effort` flags. Source: https://antigravity.google/docs/cheatsheet/. So a function must accept two kinds of provider: a CLI agent, or a web service called with a key. Your decision is question 2.

Comments on these two facts (optional):
Answer: how would you create a tool or service based functionality/role defaults?

---

## 2. Lean rig: my proposal

1. Talos measures its own token use separately from the agents' work, so "lean" can be checked.
2. Anything code can do (routing, status, rule matching, conflict detection) never calls a model.
3. Housekeeping (handoff summaries, digests, titles) goes to a small local model, or is skipped. It is never silently sent to an expensive model.
4. Handoffs carry a short brief, not a transcript; auditors read the diff, not the repository.
5. A fallback runs only on defined triggers, never at the same time as the primary.

On a Mac, Apple's Foundation Models framework offers an on-device model on macOS 26 and later (https://developer.apple.com/documentation/foundationmodels). Its 4K–8K token context window fits summaries, not coding (https://developer.apple.com/documentation/foundationmodels/detecting-available-apple-foundation-models).

Do you accept these five rules? Write `yes`, or the rule numbers to change and how.
Answer: yes

---

## 3. Flaws in the current context

Each flaw is settled by the question named after it. Use the slot here only if you want to say more than that question allows.

**F1 Platforms:** the package says macOS only with SwiftUI; your correction says three native platforms. Settled by question 43.
Answer:

**F2 What the rig is:** the package says Talos only hosts CLIs; presets with API keys mean Talos calls services itself. Settled by question 1.
Answer:

**F3 Privacy:** "nothing logged, nothing leaves the machine" conflicts with history, cost tracking and API providers. Settled by question 38 and 42.
Answer:

**F4 Org scope:** it has nothing to count while cloud and collaboration are out of scope. Settled by question 47.
Answer:

**F5 Billing:** it is out of scope, but cost and budgets are now in. Settled by question 39 and 40.
Answer:

**F6 Midjourney:** no official API exists. Settled by question 13.
Answer:

**F7 Approvals:** panel approvals and approval rules assume Talos can answer every CLI's permission prompt. Settled by question 27.
Answer:

**F8 Lean:** auditors, fallbacks and context orchestration each add model calls. Settled by question 25.
Answer:

**F9 Drivers:** `Session.driver` is a fixed list; presets need user-defined providers. Settled by question 2.
Answer:

**F10 Tags:** board tags and functions are two overlapping ways of naming work. Settled by question 15.
Answer:

**F11 Prototype exclusions:** real PTY, libghostty and LLM were excluded for the prototype and must return for the real build. Settled by question 55.
Answer:

---

## 4. Questions

### The rig

**1.** (F2) Does Talos itself call model and service APIs, or does it only start and supervise CLIs such as Claude Code, Codex and agy? Or both?
Default: both. CLIs do the coding; the rig makes direct calls only for functions with no CLI (for example image generation) and for housekeeping.
Answer: i agree with default option but there needs to be an option to use local models as well, (eg- custom bonsai models)

**2.** Can a function's provider be either kind: a harness CLI (agy, Claude Code) or a web service called with a key?
Default: yes, with a `kind` field on each provider.
Answer:

**3.** How does an agent use a function such as `imageengine`: as a tool Talos offers to every harness (for example through MCP), as a command the agent runs (`talos call imageengine …`), or only by the user and the orchestrator?
Default: a tool offered to harnesses, plus the router for the user.
Answer:

**4.** What is a Project Orchestrator in practice: an agent with a model of its own (which function runs it?), or code that routes messages to agents? Who answers when I type plain text in the router?
Default: an agent, run by the `planner` function.
Answer: default can work but it could also be a harness cli that orchestrates, the rig input prompt that the user gives is processed by the talos-rig (local or cloud based on user preference) and the rig smartly routes the prompt to the right project -> project orchestrator,

**5.** What does the `rig-local` driver run today, and what should it become?
Default: unknown; needs your answer.
Answer: this is my lightweight custom router and orchestration engine that has proper guardrails to be used with a local model or cloud models.

### Function presets

**6.** Is this reading right: a function has an ordered list of providers (first is primary, the rest are fallbacks) and a set of attached skills?
Default: yes.
Answer: yes

**7.** Are functions set once for the user, per project, or both with the project overriding?
Default: both, project overrides.
Answer: project specific function preferences along with an option to have the same function for all projects

**8.** What triggers a fallback: an error, a rate limit, a timeout, a budget reached, an auditor rejecting the result? Automatic, or ask first?
Default: automatic on error, rate limit and timeout; ask on budget; never on quality alone.
Answer: default is right, but user can choose fallback based on quality

**9.** What does "alt auth" cover: sign-in through the vendor's own CLI, a subscription login, an environment variable, cloud credentials? Which must v1 support?
Default: API key and the vendor CLI's own sign-in.
Answer:

**10.** Where are keys kept?
Default: only in the system's credential store (Keychain, Windows Credential Manager, Secret Service). Never in project files, logs or events.
Answer:

**11.** "Effort" exists only for some models. What is shown for services without it (image generation), and are other settings needed (size, quality, temperature)?
Default: effort shown only where supported; a free-form "options" field for the rest.
Answer:

**12.** What is a "skill" here: a folder with instructions (the format Claude Code and agy use), an MCP server, a prompt file, or all three? Where are skills stored, and how do they reach a harness that has its own format?
Default: instruction folders, stored per user and per project, copied or linked into each harness's own location.
Answer:

**13.** (F6) Midjourney has no official API. Use another image service as the example, or accept an unofficial relay and its risk?
Default: another service with an official API.
Answer: this was used just as an example

**14.** Which functions ship by default, and can the user add their own? Your list: imageengine, planning, executors, auditors, design, refactor, security, testing. Candidates to add: research, documentation, review, summarizer (housekeeping).
Default: your eight plus `summarizer`; user-defined functions allowed.
Answer:

**15.** (F10) Do functions and board tags become one list, so a "Security" card is dispatched to the `security` function by default?
Default: yes; tags stay as labels, the function is chosen from the tag and can be changed in the Spawn dialog.
Answer:

**16.** Does an agent on the graph show its function (a "security" node), and can one function run several agents at once?
Default: yes to both.
Answer:

### Context orchestration

**17.** Which of these should it do, in order of importance: (a) hand a short brief to the next agent when work moves or falls back, (b) keep a shared project memory all agents read, (c) decide which files and documents each agent is given, (d) trim or summarize an agent's context when it fills up?
Default: a, then b, then c; d is left to each CLI.
Answer:

**18.** Where does shared context live: in the repository (AGENTS.md, docs), in Talos's own store outside it, or both? Is it committed to Git?
Default: project knowledge in the repository and committed; per-task briefs in Talos's store.
Answer:

**19.** On a fallback in the middle of a task, what carries over: the full transcript, a summary, the changes so far, the board card?
Default: card + summary + the changes so far; never the full transcript.
Answer:

**20.** Who writes the summary: a local model, the outgoing agent, or a cheap provider?
Default: the outgoing agent if it can still answer; otherwise the `summarizer` function.
Answer:

**21.** Can the user see, and edit, what an agent was given?
Default: see, yes; edit before sending, yes.
Answer:

### Lean rig

**22.** Which machines must Talos run well on (minimum memory, Apple silicon only)?
Default: Apple silicon, 16 GB.
Answer: Apple silicon (16 GB), windows desktop, linux desktop

**23.** May Talos download a local model itself (several GB), or only use what is already there (the system's on-device model, a local server the user runs)?
Default: only what is already there; no download in v1.
Answer: only what is already there; no download in v1 but final version should suggest light weight models that can be downloaded from hf.

**24.** What may a local model do: housekeeping only (summaries, digests, titles, sorting approvals), or real work as a provider too?
Default: housekeeping by default; usable as a provider if the user chooses it.
Answer: housekeeping by default; usable as a provider if the user chooses it. the local model should also handle project routing.

**25.** (F8) Is there a target for Talos's own overhead (for example, at most 5% of the tokens the agents use), and hard caps per project or per day?
Default: show it; warn above 5%; no hard cap in v1.
Answer:

**26.** If no local model is available, may housekeeping go to a cloud provider?
Default: only if the user turns it on; otherwise those steps are skipped.
Answer:

### Approvals and safety

**27.** (F7) How does Talos read and answer a CLI's permission prompt: the CLI's own hooks, reading the screen, or both? Which CLIs are supported in v1?
Default: hooks only; a CLI without them gets "Answer in the terminal".
Answer:

**28.** What does an approval rule match (exact command, a pattern, a kind of tool, a path), at what scope (agent, project, everywhere), and does it expire?
Default: command pattern, per project, no expiry, listed and removable in Settings.
Answer:

**29.** Are some commands never auto-approved (force push, deleting outside the project, reading credentials)? Does Talos sandbox agents itself, or rely on each CLI's sandbox?
Default: a fixed never-auto list; rely on each CLI's sandbox.
Answer:

**30.** "Stop everything": interrupt (the agent stays, like Ctrl+C), pause, or end the sessions? Per project and for all projects?
Default: interrupt, per project and global, with a confirmation that lists the agents.
Answer:

### Review, Git, worktrees

**31.** Is the diff view part of Talos, or does Talos open an external tool? Can the user send comments back to the agent from it?
Default: built in, read-only diff with "send comment to agent".
Answer: built in, read-only diff with text select to follow-up - "send comment to agent".

**32.** One worktree per agent by default? Where are they created, how are branches named, when are they cleaned up?
Default: yes; under the project's `wt/` folder; `talos/<agent-name>`; cleaned up after merge, on confirmation.
Answer:

**33.** How does accepted work land: a local merge, a pull request, or both? Which hosts?
Default: both; GitHub through the `gh` CLI.
Answer:

**34.** Conflict warnings: warn only, or block the second agent?
Default: warn only.
Answer: warn, second agent waits till the first agent finishes editing the file

**35.** Test results in review: does Talos run the tests (it would need the command per project), or show what the agent reports?
Default: a test command per project, run by Talos on request.
Answer:

**36.** Must a project be a Git repository?
Default: yes.
Answer:

- talos should have workspaces to group projects into a umbrella project/workspace that uses individual project under it may be as feature build and agent graph
- change the way graph is viewed, the UI needs more refinement interms of how it is interactive, the active, passive , inactive projects are all differrent sizes and highlight/infocus, the graph need to be vertical tree with sub agent and nodes, zoom into the individual agent actions to view its activities in graph and tui panes, more accessiblity features,

### Sessions, history, cost

**37.** Do sessions keep running when the window closes or the app quits (a background service)?
Default: yes.
Answer:

**38.** (F3) History needs terminal output and prompts to be stored. Where, for how long, and can it be turned off per project? What is the new privacy promise?
Default: stored locally only, 30 days, off per project; promise becomes "stored on this machine, sent only to the providers you configure".
Answer: stored locally only, 30 days, off per project; promise becomes "stored on this machine, data sent only to the providers you configure but talos does not collect data for its own use or does not send data over to talos servers. Active users, type of devices, harness used are the only anonomised telemetry thats collected by talos developers".

**39.** (F5) Where do prices come from: a table the user can edit, the providers' own usage reports, what each CLI reports? What is shown for a subscription with no per-token price?
Default: what each CLI or provider reports; otherwise tokens only, marked "no price".
Answer:

**40.** At a budget limit: warn, or stop the agents?
Default: warn at 80%, ask at 100%; never stop without asking.
Answer:

**41.** Resume: use each CLI's own resume, or start a new session from a summary?
Default: the CLI's own where it exists; otherwise from a summary.
Answer:

**42.** Does anything else leave the machine: telemetry, crash reports, update checks?
Default: update checks only.
Answer: update checks only, crash reports only if the user wants to send them voluntarily.

### Platform and scope

**43.** (F1) Is v1 macOS only with Windows and Linux later, or all three together? One Rust core with three native apps?
Default: macOS first; one core, three native apps; Windows and Linux on the roadmap.
Answer:

**44.** Minimum OS versions? Liquid Glass and the on-device model both need macOS 26.
Default: macOS 26.
Answer:

**45.** How is Talos distributed (direct download, Homebrew, Mac App Store), and is it sandboxed? How does it update?
Default: direct download, not sandboxed, built-in updater.
Answer: direct download from github/website and homebrew, not sandboxed, built-in updater and homebrew.

**46.** Ghostty: is libghostty ready to embed on every target platform, and what is the fallback where it is not?
Default: needs checking per platform before the roadmap is fixed.
Answer: fall back will be deafult terminal for now, i will change it once i test and have issues

**47.** (F4) What does "Org" mean without cloud or collaboration? Remove it from v1?
Default: remove; keep User and Project.
Answer:

**48.** Are Event Bus and Approvals & Rig Telemetry the final roles of Panels 3 and 4? Where do the new features live (review, cost, functions, history): new panes, Settings, or the panels?
Default: panels stay; review and history are panes; functions and budgets are in Settings; cost joins rig telemetry. To be designed after your graph corrections.
Answer:

**49.** Removing or archiving a project: what happens to its running sessions, worktrees, history and cards?
Default: archive hides it and ends sessions after confirmation; nothing on disk is deleted.
Answer:

**50.** English only for v1?
Default: yes; strings stay externalized.
Answer:

**51.** Is Talos open source, and under which licence? It affects which dependencies are allowed.
Default: unknown; needs your answer.
Answer: Yes. Talos (talos-rig) is open source under the Apache License 2.0. This is a permissive licence that allows reuse and modification, and it includes a patent grant. Section 6 says it grants no trademark rights, so the "talos" and "talos-rig" names stay with the project. Issues and feature requests are welcome through GitHub.

### The work itself

**52.** Which agents will build Talos (Claude Code, Codex, agy, others)? It decides the entry files I write (AGENTS.md, CLAUDE.md).
Default: AGENTS.md as the single source, with a short CLAUDE.md pointing to it.
Answer: opencode, mistral vibe, agy, perplexity cli, pi (maybe)

**53.** The real repository: where is it, what is in it now, and what conventions exist (docs folder, issue tracker, CI, branch rules)?
Default: unknown; needs your answer.
Answer: skip, use the context in this project to generate project files then tell me what to transfer to the other agent

**54.** Where should to-dos live: Markdown files in the repository, GitHub issues, or both?
Default: Markdown task files in the repository, one per task.
Answer:

**55.** Which of A1–A12 are in v1, and in what order? Is there a date?
Default: v1 = the original package + A2, A7, A8, A9; then A1, A3, A11, A12; then A4, A5, A6, A10. No date.
Answer:

**56.** Who reviews an agent's work on Talos itself: you, an auditor agent, CI? Which checks are required to call a task done (tests, lint, accessibility)?
Default: an auditor agent first, then you; tests and lint required.
Answer:

**57.** Does the HTML prototype go into the real repository as the design reference, or only the tokens, the handoff and the screen specification?
Default: the whole `fable/` folder, as `design/`.
Answer:

**58.** Your graph corrections (functionality, UX, animations, accessibility): do we settle them before I write the context files? The design documents would otherwise go to the agents with known errors.
Default: yes, corrections first.
Answer:

---

## 5. How you get the context files

1. You answer the questions and we resolve F1–F11.
2. We settle the graph corrections, or you tell me to mark that part "under revision".
3. I write one folder here, `talos-context/`. It holds `AGENTS.md` (the entry point), product, requirements, architecture, roadmap, one file per task, decisions, a review checklist, open questions, a glossary and the design files.
4. You review it here. Nothing touches the real project until you say so.
5. You copy it with one command, or give me the real path and I write it on a new branch without touching code.
6. In the real project, each agent gets one instruction: "Read AGENTS.md and take the next task in docs/tasks."

Is this plan right? Write `yes`, or what to change (for example other file names, or a different folder).
Answer: yes

Step 5: do you want to copy the folder yourself, or should I write it into the real project on a new branch? If the second, give the path.
Answer: yes

---

## 6. Anything else

Corrections, extra features, or things I misunderstood:
Answer:skip
