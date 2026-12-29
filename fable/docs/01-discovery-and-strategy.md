# Talos — Step 1: Discovery and Strategy

Status: approved, then revised (revision 2, 2026-12-29) after three corrections from you. Changed passages are marked **[rev 2]**.

## Revision 2: what changed and why

You corrected three project facts. They replace assumptions 9 and 10 (English and macOS only; macOS conventions only) and parts of the context package's description of harness panes.

| Correction | Consequence for the design |
|---|---|
| Harness TUIs are the native CLIs, as in Herdr. | A harness pane is a real terminal running the real CLI (Claude Code, Codex and so on). Talos draws the pane header and nothing inside the terminal. Prompts, tool-call trees, diffs, permission questions, slash commands and the status line belong to the CLI. Talos knows a session's state from outside and mirrors a waiting permission prompt as an approval in Panel 4. |
| The UI is native per platform: Liquid Glass on macOS, WinUI 3 on Windows, the native style on Linux. | Three targets instead of one. The prototype stays platform-neutral in looks (you said no literal replicas for now) but now switches platform conventions: shortcuts, dialog button order, system font and type ramp, and in phase 2 the window chrome and menu model. Standard controls will be the OS's own in the build. |
| The terminal is packaged Ghostty. | Every terminal surface, for shells and for harness CLIs, is an embedded Ghostty surface. Its colours, font and keys come from Ghostty. Talos does not theme it. |

Notes on the Linux name: GNOME's design language is called **Adwaita**; apps get it through **libadwaita** on GTK 4 and follow the GNOME Human Interface Guidelines ([GNOME HIG, UI styling](https://developer.gnome.org/hig/guidelines/ui-styling.html)). I assume that is the Linux target; see open question 10.

Reading the rest of this document: shortcuts outside section 6.2 are written in macOS notation, and section 6.2 gives the Windows and Linux equivalents. "TUI pane" and "harness TUI" mean a terminal pane running the harness CLI.

Legend addition: **[corrected]** — a fact you corrected on 2026-12-29; binding.

Legend used throughout:

- **[package]** — stated in the context package; binding.
- **[assumed]** — one of the 14 assumptions you accepted with "proceed with best UI assumptions".
- **[proposed]** — my recommendation that goes beyond the package. Not built unless you approve it.

---

## 1. Design position

Talos is not a page-based app. It is one spatial workspace where the question is always the same: "which of my agents needs me, and where is it?" The strategy follows from that.

1. **Attention first.** The three signals from the `user / org / project` card (red = needs approval, yellow = running, green = completed) become the single status language of the whole app. The same three signals appear on project rows, dock nodes, collapsed rails and the status bar, always in the same order and always with a number and a shape, never colour alone.
2. **Stable frame, fluid centre.** Panels 1–4 never move **[package]**. All change happens in the centre stage, so the user's spatial memory of the frame is never broken.
3. **The keyboard belongs to the terminal.** **[rev 2]** A focused terminal pane, whether it runs a shell or an agent CLI, receives every plain key and every Ctrl chord. On macOS, Talos commands always include ⌘. On Windows and Linux, where there is no ⌘, they use Ctrl+Shift or Alt, the convention terminal apps already follow there. This is the one rule that makes ten terminals and an app shell coexist.
4. **One command registry.** The menu bar, command palette, context menus and router slash commands are four views of the same command list, so names and shortcuts never disagree. Each platform renders that one list in its own menu model (section 6.6).
5. **Native frame, Talos content.** **[rev 2]** Window chrome, standard controls, menus, dialogs and materials are the platform's own. Talos draws only what no platform provides: the graph, the status language, the pane strip, the board and the event and approval rows. The terminal interior belongs to Ghostty and the program inside it.
6. **Nothing risky happens blind.** Shell commands and approvals always show their target (project, working directory, PTY) before they run.

---

## 2. Proto-personas

These are assumption-based proto-personas derived from the "primary users" line of the context package. They are not research findings and should be replaced when real user data exists.

### P1 — Maya, solo builder ("ship in parallel")

- **Setup:** 2–3 repos, 3–6 harness sessions, 1–2 shells. One 14–16" laptop display, sometimes an external monitor.
- **Goal:** Turn a plan into running agents quickly and keep them unblocked.
- **Pain:** Agents silently waiting on a permission prompt in a terminal tab she is not looking at.
- **Needs from Talos:** Dispatch from a plan card; a single obvious "something needs you" signal; fast approve/deny.

### P2 — Dev, tech lead ("triage and review")

- **Setup:** 4–20 projects, 10–20+ PTYs, a wide external display.
- **Goal:** Supervise many orchestrators, review output, keep the roadmap current.
- **Pain:** Losing track of which agent belongs to which project and worktree; reviewing work across scattered windows.
- **Needs from Talos:** Cross-project filters and counts (`user / org / project` scope), the event bus, Kanban Review column, jump from card to agent.

### P3 — Sam, terminal-native engineer ("never leave the keyboard")

- **Setup:** Lives in Ghostty and tmux-style workflows; many shells next to harness TUIs.
- **Goal:** Operate everything without the mouse at terminal speed.
- **Pain:** GUI apps that steal terminal keystrokes or need a pointer to resize and switch panes.
- **Needs from Talos:** ⌘-only app shortcuts, spatial focus movement, keyboard resizing of panes, real terminals that keep every key, `!commands` in the router.

### P4 — Noor, low-vision engineer ("same power, higher contrast")

- **Setup:** macOS Increase Contrast on, text at 125–150%, Reduce Motion on, heavy keyboard use.
- **Goal:** The same density of control as everyone else.
- **Pain:** Status conveyed by colour only; thin focus rings; layouts that break when text grows.
- **Needs from Talos:** Shape + label + number for every status; 2px+ focus indicators; layouts that reflow at 150%; no motion-dependent meaning.

---

## 3. Key scenarios

| # | Scenario | Persona | Flow | Success looks like |
|---|---|---|---|---|
| S1 | Morning triage | Maya, Dev | Launch → last session restored → red count shows 3 → jump to next approval → read command and target → approve or deny → next | All approvals cleared without touching the mouse; TUI box, Panel 4 and counters agree at every moment |
| S2 | Dispatch from a plan | Maya | `/plan` or inline add → card in Future Plans → Dispatch → agent node appears on graph, TUI pane opens, card moves to Building | One action from idea to running agent; card and agent stay linked |
| S3 | Agent and shell side by side | Sam | Open agent TUI → spawn Ghostty in same project → drag or key-resize the splitter → `cols × rows` updates live | Both panes usable at once; Panels 1–4 did not move |
| S4 | Cross-project routing | Dev, Sam | Focus router → `@project3 /spawn test agent` or `@project1 !cargo test` → preview shows target → Enter | Command lands in the right project; a `!command` opens or reuses a Ghostty pane there |
| S5 | Failure and recovery | All | Network drops → networked harnesses show an error state, local workers and shells keep running → queued router commands are listed → network returns → retry with backoff. Separately: PTY exits → pane shows exit state with Restart | User always knows what is broken, what still works, and what will happen next |
| S6 | Review and complete | Dev | Board → Review card → jump to its agent TUI → mark Completed → green count increments | Roadmap reflects reality; action is undoable |
| S7 | Many panes on a small window | Maya | 6 panes open at 1120×700 → strip scrolls horizontally → pane map shows all six with status → jump to any | No pane is ever "lost" off-screen |
| S8 | First run | All | Welcome → add first project → spawn first agent or terminal | Reaches a live pane in under a minute |

---

## 4. Information architecture

### 4.1 Sitemap

```
Talos
├── Main window (one per app)
│   ├── Title bar
│   │   ├── Window controls (traffic lights, leading edge)
│   │   ├── Wordmark + focused project / branch
│   │   ├── Left-rail and right-rail toggles
│   │   ├── Primary actions: New agent, New terminal, Board, Command palette
│   │   └── Connection indicator (network + daemon)
│   ├── Banner slot (offline, daemon reconnecting, update ready, recovered session)
│   ├── Left rail
│   │   ├── Panel 1 — Projects [package]
│   │   │   └── Row: name, state, repo/branch, PTY count, task progress, three signals
│   │   └── Panel 2 — Agents & PTYs [package]
│   │       ├── Filter: Current project | All
│   │       └── Tree: project → harness → subagent; Ghostty terminals
│   ├── Centre stage
│   │   ├── Graph view (Full or Slim) [package]
│   │   │   ├── Nodes: harness, subagent, Ghostty
│   │   │   ├── Orchestrator dock (Full) / project switcher (Slim)
│   │   │   ├── Graph controls: fit, reset layout, spawn
│   │   │   ├── Router prompt (@project, /command, !command)
│   │   │   └── Scope card: user | org | project + red / yellow / green counters
│   │   └── Pane strip [package]
│   │       ├── Pane map (overview of open panes) [proposed]
│   │       ├── Harness pane (terminal running the CLI)
│   │       ├── Ghostty terminal pane
│   │       └── Board pane: Future Plans, Building, Review, Completed
│   ├── Right rail
│   │   ├── Panel 3 — Event Bus [assumed]
│   │   └── Panel 4 — Approvals & Rig Telemetry [assumed]
│   └── Status bar
│       └── Daemon, network, focused project/branch, PTY count, focused pane cols×rows, three signals
├── Overlays
│   ├── Command palette (⌘K)
│   ├── Router autocomplete (@, /, !)
│   ├── Context menus (project, session, pane header, card, event, approval)
│   ├── Tooltips, toasts (with Undo)
│   └── Dialogs
│       ├── Add project
│       ├── Spawn agent (driver, worktree, initial task)
│       ├── End session (confirm)
│       ├── Approve all (confirm, lists every command)
│       ├── Delete card (confirm)
│       ├── Card details (edit title, description, tag, linked agent)
│       ├── Keyboard shortcuts
│       ├── Permission prompts (folder access, notifications)
│       ├── Session recovered (after crash)
│       └── Update ready / release notes
├── Settings window (⌘,)
│   ├── Appearance: theme, density, text size, reduce motion
│   ├── Keyboard: shortcut reference
│   ├── Notifications: which events notify
│   ├── Privacy: what is logged
│   └── Updates: automatic checks, install on quit
└── First run
    ├── Welcome
    ├── Add your first project
    └── Spawn your first agent or terminal
```

### 4.2 Why this shape

- **One main window, no routed pages.** Every job in the package is about seeing several live things at once. Pages or top-level tabs would hide concurrent agents, which defeats a multiplexer.
- **Settings is deliberately small.** It only hosts options the package already implies (themes, density, reduced motion, notifications, updates). Harness paths, terminal fonts and similar are not in the package and are left out.
- **"Add project" exists because first run and the empty state need it.** The package lists projects but does not say how one is created; see open question 7.

### 4.3 Object model the UI exposes

| Object | Lives in | Opens as | Primary actions |
|---|---|---|---|
| Project (orchestrator) | Panel 1, dock, slim switcher | Focus change; its Board pane | Focus, open Board, spawn agent, spawn terminal |
| Harness session **[rev 2]** | Panel 2, graph node | Terminal pane running the harness CLI | Attach/detach, interrupt, clear, end |
| Subagent **[rev 2]** | Panel 2 (nested), graph node | Terminal pane, if the subagent has its own PTY (open question 12) | Same as harness |
| Shell terminal | Panel 2, graph node | Terminal pane running a shell | Attach/detach, clear, end |
| Approval request **[rev 2]** | The CLI's own permission prompt inside the terminal; mirrored in Panel 4 and the red counter | Focus on the waiting harness | Approve, deny (Panel 4), or answer the CLI directly |
| Kanban task | Board pane | Card details | Add, edit, move, dispatch, jump to agent, complete, delete |
| Event | Panel 3 | Jump to its source | Filter, copy, jump |

---

## 5. Navigation model

| Mechanism | Role | Why |
|---|---|---|
| **Left rail (Panels 1 + 2)** | "Where": choose project, find a session | Object lists belong at the leading edge on macOS (Finder, Xcode navigator). They scale to 20+ projects and 50+ sessions with filtering, which a graph alone cannot. |
| **Graph** | "Shape": hierarchy and live state of the focused project | Parent/child and status relationships are spatial; a tree row cannot show them at a glance. It stays interactive when slim **[package]**. |
| **Pane strip** | "Work": the actual terminals and board | Side-by-side full-height panes keep concurrent work visible. Horizontal scroll is contained inside the centre stage **[package]**. |
| **Right rail (Panels 3 + 4)** | "What is happening / what needs me" | Monitoring belongs at the trailing edge, like an inspector, so it is peripheral but always in the same place. |
| **Command palette (⌘K)** | Operate Talos: jump to any project, session, pane, card; run any app command | Lists stop scaling past a few dozen objects, and keyboard users need one fast entry point. |
| **Router prompt (⌘L)** | Talk to orchestrators: `@project`, `/commands`, `!commands` | Kept separate from the palette on purpose. Palette = control the app. Router = send work to agents and shells. Mixing them would make a mistyped navigation query run as a shell command. |
| **Native menu bar** | Complete, discoverable list of every command and shortcut | Expected on macOS, required for VoiceOver and Full Keyboard Access users, and it documents the shortcuts. |
| **Context menus** | Object-specific commands at the pointer or via the Menu key / ⌃Return | Fast for pointer users; always a subset of the menu bar so nothing is context-menu-only. |
| **Top-level tabs** | Not used | The pane strip already does the job of tabs while keeping panes visible together. Segmented controls are used only for local switches: Current/All, user/org/project, Settings sections. |

### 5.1 Graph: Full and Slim

- **Full** (no panes open): nodes grow upward from the orchestrator dock; all projects are in the dock **[package]**.
- **Slim** (one or more panes open): only the focused project is shown, laid out vertically **[package]**. I am treating the slim graph as a **spine**:
  - The focused orchestrator sits at the base, its sessions stack above it with status.
  - Other projects reduce to a compact switcher at the base of the spine, so "switch orchestrators" still works from the slim graph.
  - Every node whose pane is open shows the pane's number (1–9). The same number is in the pane header and is the ⌘-number shortcut, so node, pane and shortcut are one mental link.
  - The spine has its own splitter and remembers its width.
- **Returning to Full:** a "Graph focus" command expands the graph over the strip without closing panes; toggling again restores them.

### 5.2 Pane strip

- New panes open to the right of the focused pane at default widths (about 390px for terminals, 680px for the Board) **[package]**.
- Each splitter resizes the pane on its leading side and updates `cols × rows` live **[package]**.
- **Pane map [proposed]:** a slim row at the top of the strip with one chip per open pane (number, name, status). It appears only when panes overflow the visible width. It is a way-finding aid for the horizontal scroll the package already requires, not a new capability.
- **Detach** closes the pane but leaves the session running (it stays in Panel 2 and on the graph). **End session** stops the process and asks for confirmation.

### 5.3 Focus regions and order

Tab order follows visual order: title bar → left rail (Panel 1, Panel 2) → graph → router → scope card → pane strip (pane 1…n) → right rail (Panel 3, Panel 4) → status bar.

Because terminals capture Tab, region movement never depends on Tab:

- **⌥⌘← / ⌥⌘→** move focus spatially: left rail ↔ graph ↔ pane 1 … pane n ↔ right rail.
- **⌥⌘↑ / ⌥⌘↓** move between the two panels within a rail.
- Inside a list, tree, graph or board, arrow keys move between items (one Tab stop per widget).

---

## 6. Desktop patterns

### 6.1 Keyboard-first use

- **Rule [rev 2]:** plain keys and Ctrl chords always go to the focused terminal. Talos shortcuts contain ⌘ on macOS and use Ctrl+Shift or Alt on Windows and Linux.
- **Graph by keyboard:** ↑ to a child, ↓ to the parent, ←/→ between siblings, Return opens or focuses the pane, Space selects. ⌥+arrows nudge a node by 8px, which is the non-drag alternative to node dragging.
- **Splitters by keyboard:** focusable separators; ←/→ resize by 16px, ⇧←/⇧→ by 64px, Home/End jump to min/max, Return resets to default.
- **Board by keyboard:** arrows move between cards and columns; a "Move to" menu and shortcut move a card without dragging.
- **Approvals by keyboard [rev 2]:** inside the terminal, the CLI's own permission prompt takes whatever keys that CLI defines; Talos does not intercept them. In Panel 4, each mirrored request has Approve and Deny buttons, and ⇧⌘A (Ctrl+Shift+A) jumps to the next pending request from anywhere. Answering in either place resolves both.
- Every drag interaction has a keyboard and a single-click equivalent (WCAG 2.2, 2.5.7 Dragging Movements).

### 6.2 Shortcuts (native intent) [rev 2]

All bindings are **[proposed]**. The single source in the prototype is the `KEYMAP` table in `js/components.js`; labels in menus, tooltips and the palette are generated from it.

| Action | macOS | Windows | Linux | Convention it follows |
|---|---|---|---|---|
| Command palette | ⌘K | Ctrl+Shift+K | Ctrl+Shift+K | Stated in the brief (Ctrl/Cmd+K) |
| Focus router prompt | ⌘L | Ctrl+Shift+L | Ctrl+Shift+L | "Go to location" |
| New terminal in focused project | ⌘T | Ctrl+Shift+T | Ctrl+Shift+T | New tab in terminal apps |
| Spawn agent | ⇧⌘N | Ctrl+Shift+N | Ctrl+Shift+N | "New" family |
| Open Board for focused project | ⌘B | Ctrl+Shift+B | Ctrl+Shift+B | Mnemonic |
| Focus pane 1–9 | ⌘1–9 | Alt+1–9 | Alt+1–9 | Tab switching in terminal apps |
| Switch to project 1–9 | ⌥⌘1–9 | Ctrl+Alt+1–9 | Ctrl+Alt+1–9 | Paired with the above |
| Move focus to next / previous pane | ⌥⌘→ / ⌥⌘← | Ctrl+Alt+→ / ← | Ctrl+Alt+→ / ← | Pane navigation in multiplexers |
| Toggle left rail / right rail | ⌘0 / ⌥⌘0 | Alt+0 / Ctrl+Alt+0 | Alt+0 / Ctrl+Alt+0 | Xcode navigator and inspector |
| Toggle Panel 1–4 | ⌃⌘1–4 | Alt+Shift+1–4 | Alt+Shift+1–4 | — |
| Graph focus (Full ↔ Slim) | ⇧⌘G | Ctrl+Shift+G | Ctrl+Shift+G | Mnemonic |
| Jump to next pending approval | ⇧⌘A | Ctrl+Shift+A | Ctrl+Shift+A | Mnemonic |
| Interrupt focused harness | ⌘. | Ctrl+Shift+. | Ctrl+Shift+. | macOS "cancel" |
| Detach focused pane | ⌘W | Ctrl+Shift+W | Ctrl+Shift+W | Close tab; the session keeps running |
| Copy / Paste | ⌘C / ⌘V | Ctrl+Shift+C / V | Ctrl+Shift+C / V | Terminal convention on Windows and Linux |
| Undo | ⌘Z | Ctrl+Z | Ctrl+Z | Standard. On Windows and Linux it reaches Talos only while focus is outside a terminal; inside one, Ctrl+Z is the shell's suspend key and Undo stays available from the menu and the toast. |
| Redo | ⇧⌘Z | Ctrl+Y | Ctrl+Shift+Z | Standard on each platform |
| Settings | ⌘, | Ctrl+, | Ctrl+, | Standard |
| Keyboard shortcuts | ⌘/ | Ctrl+Shift+/ | Ctrl+? | GNOME uses Ctrl+? |
| Quit | ⌘Q | Alt+F4 | Ctrl+Q | Standard on each platform |
| Dismiss overlay | Esc | Esc | Esc | Standard |

Why Ctrl+Shift on Windows and Linux: a shell or agent CLI already uses Ctrl+K, Ctrl+L, Ctrl+W, Ctrl+B and Ctrl+T, so Talos cannot take them while a terminal has focus.

**Prototype caveat:** a browser reserves some of these (⌘T, ⌘W, ⌘N, ⌘1–9, Ctrl+Shift+T, Ctrl+Shift+N, sometimes ⌘L). The HTML prototype binds the native shortcut where the browser allows it and adds a documented browser-safe alias where it does not. The alias table goes in `HANDOFF.md`.

### 6.3 Drag and drop

| Interaction | Status | Non-drag alternative |
|---|---|---|
| Drag graph nodes to reposition | [package] | ⌥+arrows nudge |
| Drag pane and graph splitters | [package] | Arrow keys on the splitter; Return resets |
| Drag Kanban cards between columns | [package] (implied by a Kanban board) | "Move to" menu and shortcut |
| Drag a node or Panel 2 row into the strip to open it at that position | [proposed] | Return / click opens to the right of the focused pane |
| Drag a pane header to reorder panes | [proposed] | "Move pane left/right" commands |
| Drop a folder from Finder onto Panel 1 to add a project | [proposed] | Add project dialog |

### 6.4 Multi-window

- **Windows [rev 2]:** one main window. Settings is a separate window on macOS, and a dialog on Windows (`ContentDialog` or a settings page) and Linux (`AdwPreferencesDialog`). The prototype shows it as a dialog on every platform.
- **Persistence:** window size, rail and panel collapse state, open panes, pane widths, slim-graph width, scope mode and focused project are saved and restored. The prototype uses `localStorage`.
- **Multi-monitor:** restore on the display the window was last on; if that display is gone, clamp into the visible frame of the main display. Layout uses logical points only, so mixed-DPI setups need no special cases. Documented for the port; simulated by the window-size selector.
- **Pop-out panes into their own window:** [proposed], not included. See open question 2.

### 6.5 Context menus

Every context menu is a subset of the menu bar.

- **Project:** Focus, Open Board, Spawn Agent, New Terminal, Copy Path, Remove from Talos…
- **Session (node or row):** Open Pane / Focus Pane, Detach, Interrupt or Resume, Clear, Restart (when exited), Copy PTY Device, End Session…
- **Pane header [rev 2]:** Move Left, Move Right, Reset Width, Clear, Detach, End Session… (TUI / Raw is removed: with native CLIs there is only one view; see open question 11.)
- **Kanban card:** Open Details, Dispatch, Jump to Agent, Move to ▸, Mark Completed, Delete…
- **Event:** Jump to Source, Copy Message, Filter to This Project
- **Approval:** Approve, Deny, Show in Harness, Copy Command

Items ending in "…" open a confirmation. Opened with right-click, the Menu key or Shift+F10, and on macOS also ⌃-click. **[rev 2]** A right-click inside a terminal belongs to Ghostty and the program in it; Talos context menus are on Talos chrome only.

### 6.6 Menus per platform [rev 2]

The command list is the same everywhere. How it is presented follows each platform.

| Platform | Menu model |
|---|---|
| macOS | System menu bar with the eight menus below. |
| Windows | A WinUI `MenuBar` in the title bar row, with the same menus minus the Talos menu: Settings moves to File, About and Check for Updates move to Help. |
| Linux (GNOME) | No menu bar; the GNOME guidelines use a primary menu in the header bar instead. The primary menu holds Settings, Keyboard Shortcuts, Check for Updates and About Talos. Everything else is reached from the command palette, context menus and the header bar buttons. |

| Menu | Contents |
|---|---|
| Talos (macOS only) | About, Check for Updates…, Settings…, Hide, Quit |
| File | Add Project…, Spawn Agent…, New Terminal, Detach Pane, End Session… |
| Edit | Undo, Redo, Cut, Copy, Paste, Select All, Clear Pane |
| View | Command Palette, Graph Focus, Left Rail, Right Rail, Panels 1–4, Theme ▸, Density ▸, Text Size ▸ |
| Project | Switch Project ▸, Open Board, Focus Router, Scope ▸ (User, Org, Project) |
| Session | Interrupt, Next Approval, Approve All… |
| Window | Minimize, Zoom, Focus Next/Previous Pane, pane list |
| Help | Keyboard Shortcuts, Talos Help |

In the prototype the menu bar is drawn inside the simulated window, since a web page cannot own the system menu bar. Phase 2 switches the simulated chrome with the platform setting: traffic lights at the leading edge on macOS, caption buttons at the trailing edge on Windows, a header bar with a primary menu on Linux.

### 6.7 Background presence [rev 2]

- **Badge [proposed]:** pending-approvals count on the Dock icon (macOS) or taskbar button (Windows). GNOME has no app badge; the notification covers it.
- **Status item [proposed]:** a macOS menu bar extra or Windows notification-area icon showing the three counts and a list of pending approvals (each opens Talos at that approval). No approve action here, for the reason in 6.8. GNOME has no tray, so nothing there.
- Neither is in the package; see open question 3. If approved, the prototype shows them as a small static mock only.

### 6.8 Notifications

- **In-app (toasts):** used when Talos is frontmost. Confirmations carry Undo where the action is reversible. **[rev 2]** Native form: a custom overlay on macOS, `InfoBar` or a custom overlay on Windows, `AdwToast` on Linux (one action at most, which the Undo pattern already fits).
- **System notifications:** only when Talos is not frontmost, for: approval requested, agent finished or card ready for review, PTY exited or harness crashed, network lost or restored.
- **Safety rule:** an approval notification offers "Review" only, never "Approve". Approving a shell command without seeing its full text and target is a real risk.
- **Privacy rule:** notification text names the project and agent but not the command or prompt content.
- **Permission:** asked the first time a notification would be useful (the first approval that arrives while Talos is in the background), with a plain explanation, not at launch.

### 6.9 File associations

- None in this phase. Nothing in the package defines a Talos document type.
- Opening a folder with Talos (Dock drop or "Open With") would add it as a project: [proposed], tied to open question 7.

### 6.10 Deep links

- **[proposed] scheme:** `talos://project/<id>`, `talos://session/<id>`, `talos://approval/<id>`, `talos://project/<id>/board/<taskId>`.
- Used by notifications and a "Copy Link" command.
- **Safety rule:** deep links only navigate and focus. They never run a command, approve a request, or spawn a session.
- In the prototype these are simulated with the URL hash (`index.html#/session/<id>`).

### 6.11 Auto-update UX

- Checks happen in the background and never block.
- When an update is ready: a quiet indicator in the status bar and the Talos menu; no modal.
- Default is "install on quit". "Restart now" lists how many sessions are running and asks for confirmation, because a restart ends PTYs.
- Release notes open in a dialog from the indicator.
- After updating, a one-line "Updated to x.y" toast with a link to the notes.
- **[rev 2]** The update channel is unknown and now differs per platform (for example a direct download with an updater, a store, a package manager or Flatpak, where the system updates the app and Talos shows no update UI at all); see open question 5.

---

## 7. Resilience and undo (strategy level)

| Area | Approach |
|---|---|
| Undo / redo | Covers board edits (add, edit, move, complete, delete), pane detach, panel and layout changes. One linear history, ⌘Z / ⇧⌘Z, each undoable action also offers Undo in its toast. |
| Not undoable | Approving a command, ending a session, anything sent to a PTY. These are confirmed up front or made explicit in the UI instead. |
| Autosave | Layout and board state save continuously; there is no Save command. |
| Optimistic updates | Approve/deny, card moves and dispatch update immediately and roll back with an explanatory toast if the core rejects them. |
| Offline | Local workers, shells and the board keep working. Networked harnesses show an error state. Router commands aimed at them are queued and listed, and retried with backoff when the network returns. |
| Daemon disconnected | Banner with reconnect attempts and a manual Retry; panes show last-known output, clearly marked stale, with input disabled. |
| PTY exited / crashed | The pane stays open showing the exit state and a Restart action. |
| Crash recovery | On relaunch, the last layout is restored and a banner says which sessions were recovered and which ended. |

---

## 8. Open questions

None of these block Step 2. Each has a default that I will follow unless you say otherwise.

Questions 10–14 were added in revision 2.

1. **Project orchestrator pane:** Does a project orchestrator have its own terminal-style pane, or does opening it always open that project's Board? Default: it opens the Board, as the package states.
2. **Pop-out windows:** Should a pane be able to move into its own window for a second monitor? Default: no.
3. **Dock badge and menu bar extra:** Wanted? Default: documented only, not mocked.
4. **Deep links:** Is `talos://` acceptable as the scheme? Default: yes, simulated via URL hash.
5. **Update mechanism:** which channel on each platform? This changes the update wording and whether update UI exists at all. Default: neutral wording.
6. **"org" scope:** With cloud and org features out of scope, what does the org count aggregate? Default: mock numbers, labelled as sample data.
7. **Creating a project:** Is "add a local repository folder" the right way a project comes to exist? Default: yes.
8. **Proposed drag-and-drop extras** (drag to open at a position, reorder panes, drop a folder): include or leave out? Default: include reorder and drag-to-open; leave out folder drop.
9. **Pane map:** Include? Default: yes.
10. **Linux toolkit:** Is the Linux target GNOME's Adwaita (GTK 4 + libadwaita)? KDE users would get a GNOME-styled app. Default: yes, Adwaita.
11. **TUI / Raw toggle:** The package lists it in the pane header. With native CLIs I see only one view, so I removed it. Is there a second view you still want (for example a read-only scrollback)? Default: removed.
12. **Subagents:** Does a subagent of a harness have its own PTY that Talos can open as a pane, or does it live inside its parent's terminal? The package's "attach pts/0x" link was drawn inside the TUI, which Talos no longer draws. Default: subagents appear as graph nodes and Panel 2 rows and open as their own pane.
13. **How Talos reads session state:** hooks from each CLI, screen detection, or both? This decides how reliable the waiting, running and done signals and the Panel 4 mirror can be, and whether Approve in Panel 4 is possible for every CLI. Default: the UI assumes state is known, and shows an "unknown" status when it is not.
14. **Ghostty on Windows:** The Ghostty app has no Windows build and its 1.4.0 release notes say the Windows GUI roadmap is dropped; they point downstream projects to libghostty, which does support Windows ([Ghostty 1.4.0 release notes](https://ghostty.org/docs/install/release-notes/1-4-0)). So on Windows "packaged Ghostty" means Talos embeds libghostty and supplies the host view itself. Is that the plan? Default: yes; the UI design is the same either way.

---

## 9. Summary

- Four proto-personas (solo builder, tech lead, terminal-native engineer, low-vision engineer) and eight scenarios drive the design.
- The app is one main window: anchored rails for "where" and "what needs me", a graph for "shape", a pane strip for "work".
- Navigation is the left rail, the graph, a spatial focus model, the command palette for operating Talos, and the router for talking to orchestrators. No top-level tabs.
- The three counters become the app-wide status language.
- All drag interactions have keyboard equivalents. Terminals keep their plain and Ctrl keys on every platform: Talos uses ⌘ on macOS and Ctrl+Shift or Alt on Windows and Linux.
- **[rev 2]** The app is native on macOS, Windows and Linux; terminals are embedded Ghostty; agent harnesses are their own CLIs inside those terminals. Talos draws the frame, the graph, the board and the status language.
- Approvals and shell commands are never actionable without their full text and target in view.
