# Talos — Step 3: Screens and Flows

Specification for every screen: layout and resizing, the eight states, destructive actions and recovery, and microcopy. It follows `01-discovery-and-strategy.md` (revision 2) and the corrections of 2026-12-29: native UI per platform, harness CLIs running as themselves in embedded Ghostty terminals.

**How to read the "Built" column.** `P2` and `P3` name the prototype phase in which a behaviour was built. **Everything in this document is now in the prototype** (`prototype/index.html`) unless a line says "not in the prototype". Where phase 3 changed a detail of the earlier text, the text below is the current one; section 16 lists those changes.

**Sources.** `[package]` = stated in the context package. `[assumed]` = my design decision, open to change. `[question]` = a project fact I do not have; the default in force is given and the question is listed in section 14.

---

## 0. Rules that apply to every screen

### 0.1 The eight states

The same word means the same thing on every screen. The test toolbar's **Screen state** selector switches the whole shell.

| State | What is true | What every screen does |
|---|---|---|
| First run | No project has been added | Explains the next step once, in centre stage. Rails show short empty states. No sample data. |
| Empty | Projects exist; this place has nothing to list | Says what belongs here and offers the action that fills it. |
| Loading | The core has not answered yet | Skeleton rows in place of content, sized like the content. Status bar: "Restoring session…". Controls that need data are disabled, not hidden. |
| Partial | Some data arrived; the rest is still coming | Shows what arrived. The missing part is marked "Starting" or "Connecting", never blank. One thin banner counts progress. |
| Error | The Talos core is disconnected **[package: daemon disconnected / reconnecting]** | Red banner with Retry. Last-known content stays visible and is marked stale. Actions that need the core are disabled and say why. |
| Offline | No network; the core is fine **[package]** | Amber banner. Local agents, terminals and the board keep working. Networked agents show "Waiting for network". Router commands are queued. |
| Permission denied | The OS has not let Talos read the project folder **[package: permission-blocked]** | Says which folder, says nothing was read, offers the fix. Other projects are unaffected. |
| Success | Normal operation | No banner. |

Three further conditions from the package are states of a single session, not of the app, and are specified with the pane (section 5): **starting harness**, **PTY exited or crashed**, and **inactive project** (section 2).

### 0.2 Colour is a signal

Indigo = live or focused. Red = needs you. Amber = running. Green = done. Every status also has a shape (diamond, triangle, check, ring) and a text label, so nothing depends on colour.

### 0.3 Copy rules

- Say what happened, then what the person can do. No blame, no codes without meaning.
- Name the target of anything risky: project, working directory, PTY.
- Buttons are verbs in title case ("End Session"). An ellipsis means a dialog follows.
- Numbers, dates and plurals go through the formatter (`Talos.t`, `Talos.i18n`); nothing is concatenated.

### 0.4 What is saved, and when

| Thing | Saved | Where (prototype) |
|---|---|---|
| Layout: open panes, pane widths, slim graph width, collapsed panels and rails, scope | On every change (autosave; there is no Save command) | `localStorage` `talos.prototype.session.v1`, in the `MuxLayoutState` shape **[package]** |
| Window size, focused project, focused pane, Graph Focus | On every change | Same key |
| Rail widths and panel heights | On every drag or key step | `talos.prototype.split.*` |
| Offline router queue | On every change | Same key as the layout |
| Theme, density, text size, motion, platform, direction | On change | `talos.prototype.settings.v1` |

No terminal content, command text or prompt text is written to logs **[assumed, privacy]**. The router queue holds the text of queued commands because it must send them later; it is cleared as soon as they are sent.

### 0.5 Undo, and what cannot be undone

| Action | Undo | Confirmation |
|---|---|---|
| Detach pane, move pane, collapse or expand a panel or rail, reset layout | Yes: Cmd/Ctrl+Z, and an Undo button in the toast where a toast is shown | None |
| Board edits: add, edit, move, complete, delete card | Yes | Delete only when the card has a linked running agent |
| Move a graph node, Reset Layout | Yes | None |
| Dispatch a card | **No** (it starts an agent). A failed start puts the card back by itself. | The Spawn Agent dialog |
| Resize a pane, rail or panel | Not a history step; double-click or Enter on the splitter restores the default | None |
| End Session | **No** | Yes, names the session, project and PTY |
| Approve, Deny, Approve All | **No** | Approve All lists every command first |
| Anything typed into a terminal, or sent by the router | **No** | Shell commands show their target before running |
| Quit while sessions run | Depends on question Q1 | Depends on question Q1 |

Undo is one linear history of 50 steps. A step that would reopen the pane of an ended session is removed from the history when the session ends, so undo can never show a pane with nothing behind it.

---

## 1. Window and shell — built P2

### 1.1 Layout

```
┌ title bar ───────────────────────────────────────────────────────────────┐
│ window controls · rail toggle · title · search/command · rail toggle     │
├ banners (0–n, only when something is wrong or new) ──────────────────────┤
│ left rail   │ centre stage                              │ right rail     │
│ ┌─────────┐ │ ┌ project bar ───────────────────────────┐ │ ┌───────────┐ │
│ │ Panel 1 │ │ │ graph (full)  or  slim graph │ panes → │ │ │ Panel 3   │ │
│ ├─────────┤ │ │                                        │ │ ├───────────┤ │
│ │ Panel 2 │ │ ├ router prompt ─────────────────────────┤ │ │ Panel 4   │ │
│ └─────────┘ │ └────────────────────────────────────────┘ │ └───────────┘ │
├ status bar ──────────────────────────────────────────────────────────────┤
```

| Part | Default | Min | Max | Notes |
|---|---|---|---|---|
| Window | 1440 × 900 | 1120 × 700 | display | Native: remember size and position per display; if the saved display is gone, open on the main display at the saved size, clamped to it. |
| Title bar | macOS 40, Windows 48, Linux 46 | — | — | Windows 48 is the documented height for a title bar that holds a search box ([Microsoft Learn](https://learn.microsoft.com/en-us/windows/apps/design/basics/titlebar-design)). |
| Left rail | 264 | 208 | 420 | Collapses to a 40px bar. |
| Right rail | 304 | 208 | 420 | Collapses to a 40px bar. |
| Centre stage | what is left | 480 | — | A rail cannot be dragged so wide that the stage drops below 480. |
| Panel 1 / Panel 3 height | 46% of the rail | 96 | rail − 96 − header | The other panel takes the rest. |
| Status bar | 24 + 1 border | — | — | Scales with text size. |

### 1.2 Resizing and collapse rules

1. **Panels never move** **[package]**. Each collapses to its header (36px; 28px in compact density); the other panel in the rail then fills the rail. Both collapsed: two headers at the top.
2. **A rail collapses to a 40px bar** with one icon per panel **[package]**. Panel 4's red pending count stays on its icon **[package]**. Clicking an icon expands the rail, expands that panel and moves focus into it.
3. **Automatic collapse** **[assumed]**: window narrower than 1360px collapses the right rail; narrower than 1200px collapses both. This is what "panels collapse at the minimum window size" means in practice: at 1120px both rails are bars and the stage is 1040px wide.
4. **The person's choice wins.** Expanding a rail by hand at a narrow width keeps it open until the window crosses a threshold again.
5. **Splitters**: drag, or focus and use arrow keys (16px; Shift = 64px), Home/End for min/max, Enter or double-click for the default.
6. **Maximized**: the window fills the display; rails keep their pixel widths and the stage takes the gain.
7. **Text at 150%**: bars and controls grow with the text; rail widths stay in pixels so the stage keeps its share. Verified at 1120 × 700 with +30% pseudo-localized text: nothing overflows.

### 1.3 Title bar per platform

| | macOS | Windows | Linux (GNOME) |
|---|---|---|---|
| Window controls | Close, minimize, zoom at the leading edge | Minimize, maximize, close at the trailing edge | Close at the trailing edge |
| Menus | System menu bar, 8 menus | `MenuBar` in the title bar row, 7 menus | Primary menu button: Settings, Keyboard Shortcuts, Check for Updates, About |
| Search / command | Centred field | Centred field | Search button |
| Rail toggles | Leading and trailing | Before the caption buttons | Leading and trailing |
| Double-click empty title bar | Zoom | Maximize / restore | Maximize / restore |

In RTL the whole bar mirrors, including the caption buttons.

### 1.4 States

| State | Shell behaviour | Built |
|---|---|---|
| First run | Title shows "Talos" only. Project actions disabled. Status bar: "No project". | P2 |
| Empty | Normal chrome; the focused project has no sessions. | P2 |
| Loading | Skeletons in all four panels and the graph. Status bar spinner: "Restoring session…". | P2 |
| Partial | Banner: "Restoring your last session: 2 of 5 sessions reconnected." | P2 |
| Error | Red banner (`role="alert"`): "Lost connection to the Talos core. Sessions keep running. Output shown may be out of date." + Retry. Status bar: "Core disconnected". | P2 |
| Offline | Amber banner: "You are offline. Local agents, terminals and the board keep working. Agents that need the network are paused." Status bar: "Offline · 2 commands queued". | P2 |
| Permission denied | No banner; the message is where the content would be (graph and Panel 2). | P2 |
| Success | No banner. Status bar: "Core connected". | P2 |

**Retry with backoff (Error).** Retry starts three attempts: now, after 1 second, after 2 seconds. The banner reads "Trying again (attempt 1 of 3)…", then "No response. Trying again in 1 second (attempt 2 of 3)." In the prototype the third attempt succeeds, the banner clears and a toast confirms: "Reconnected to the Talos core". Native: keep retrying with the delay doubling to a 30 second ceiling, and keep the Retry button for "now" **[assumed]**.

### 1.5 Crash recovery, update, minimize, quit

| Event | Behaviour | Copy | Built |
|---|---|---|---|
| Relaunch after a crash | Layout restored from the last autosave. Green banner, dismissible. | "Talos quit unexpectedly. Your layout was restored and 65 sessions reconnected. Nothing was sent to any agent while Talos was closed." | P2 (Simulate ▸ Unexpected Quit and Relaunch) |
| Sessions that did not survive | Named in the same banner; their panes show the exited state (section 5.4). | "2 sessions had ended and show as exited: test agent, subagent." | P3 |
| Update downloaded | Blue banner, dismissible; a status bar item stays until installed. Never interrupts sessions. | "A Talos update is ready. It installs the next time you quit. Running sessions are not interrupted now." | P2 (Simulate ▸ Update Ready) |
| Minimize | Sessions keep running; approvals arrive as notifications. | — | P2 |
| Close / Quit | **[question Q1]** Default in force: the window closes without a confirmation, because the package's "daemon disconnected" state implies sessions live in the core, not the window. If quitting ends sessions, this needs a confirmation that counts them. | Prototype card: "Talos is closed. Reopening restores your last layout." | P2 |

### 1.6 Status bar

Left to right: core status · network (only when offline) · focused project (opens the project switcher) · branch · last message (a polite live region; cleared after 6 seconds) · spacer · focused pane `pts/03 · 118×42` · scope name and the three counts · Update ready (only when one is).

---

## 2. Panel 1 — Projects — built P2 and P3

### 2.1 Layout

One row per project: icon, name with the three counts (approvals, running, done) beside it, then `branch · N PTYs`, then a task progress bar (completed cards of all cards, with a text alternative "9 of 30 tasks completed") **[package: repo/branch, active PTY count, task progress]**. Rows are grouped as **Focused**, **Background**, **Inactive** **[package]**. Header: title, project count, Add Project.

- Rows are 56px high (less for a project with no cards, which has no progress bar). The list scrolls; the 36px header (28px in compact density) does not.
- Not virtualized in the prototype: the mock has 24 projects. The Event Bus (section 7) shows the virtualization technique; the native list views virtualize by default.
- At the rail's 208px minimum the branch truncates first, then the name; the counts never truncate.

### 2.2 Behaviour

| Input | Result |
|---|---|
| Click, Enter or Space on a row | Focus that project: the graph, Panel 2, the title and the status bar follow. Open panes of other projects stay open and show a project badge in their header. |
| Arrow keys | Move through rows. One Tab stop for the whole list. |
| Alt+Cmd+1–9 (Ctrl+Alt+1–9) | Focus project 1–9. |
| Right-click, Menu key, Shift+F10, Ctrl+Return | Focus Project · Open Board · Add Project… |

### 2.3 States

| State | Content | Copy |
|---|---|---|
| First run | Icon, title, text, primary button | "Add your first project" / "Talos works on local repositories. Choose a folder and Talos creates an orchestrator for it. Nothing leaves your machine." / **Add Project…** |
| Empty | Same as first run (a workspace with no projects is first run) | — |
| Loading | 6 skeleton rows | (screen reader) "Loading projects" |
| Partial | All rows are listed; a project that has not reported yet shows "–" in place of its counts, with the text alternative "Counts not reported yet" | — |
| Error | Last-known rows, counts dimmed | — |
| Offline | Normal | — |
| Permission denied | The row shows a lock and "No folder access" instead of the branch | "No folder access" |
| Inactive project **[package]** | Row name in the secondary text colour with grey zero counts; opening it shows the empty graph (4.4) | — |

### 2.4 Destructive actions

None in the package. **Remove Project is not specified** and is left out **[question Q2]**.

---

## 3. Panel 2 — Agents & PTYs — built P2 and P3

### 3.1 Layout

Header: title, count, Spawn Agent. Under it a two-option segmented control, **Current** / **All** **[package]**. Rows: status glyph, name, `driver · worktree` under it, a live block while output is streaming, and the PTY device at the trailing edge **[package: status, driver, PTY device, open-pane state]**.

The list is a tree: harness → its subagents; with **All**, project → harness → subagent (the focused project starts expanded, the others collapsed, and what you expand or collapse is kept while the window is open). A row whose pane is open shows the pane number, the same number as on the node and in the pane header. In **All**, Enter on a project row focuses that project.

### 3.2 Behaviour

| Input | Result |
|---|---|
| Click, Enter or Space | Open the session's pane, or focus it if already open. |
| Right-click / keyboard equivalent | Open Pane (or Focus Pane) · Interrupt · Detach Pane (if open) · End Session… |
| Left / Right | Collapse / expand; Left again goes to the parent. |

### 3.3 States

| State | Content | Copy |
|---|---|---|
| First run | Text only | "No sessions yet" / "Agents and terminals appear here once a project exists." |
| Empty | Text and two buttons | "No agents in this project" / "Spawn an agent to start work, or open a terminal in the project folder." / **Spawn Agent…** · **New Terminal** |
| Loading | 4 skeleton rows | "Loading sessions" |
| Partial | Reconnected rows are normal; the rest show "Starting Claude Code…" and a line "Connecting to 3 more sessions…" | as shown |
| Error | Last-known rows; Interrupt and End Session disabled | Status bar on attempt: "Not available until the core reconnects." |
| Offline | Networked agents: "Waiting for network" under the name; local agents and shells unchanged | "Waiting for network" |
| Permission denied | Lock, title, text | "No folder access" / "macOS has not given Talos access to ~/Developer/helios-web. Nothing is read until you allow it." |

### 3.4 Destructive actions

**End Session…** — confirmation, Cancel focused by default, not undoable (section 13).

---

## 4. Graph, orchestrator dock, scope card — built P2 and P3

> **Superseded by `09-graph-revision.md` (graph revision 2).** Sections 4.1 to 4.5 describe the first graph: free node positions, dragging, an orchestrator dock, scope User / Org / Project. The prototype no longer behaves this way. Keep reading only for history; the pane map (5.7) and everything outside section 4 are unaffected.

### 4.1 Full graph (no pane open, or Graph Focus on)

- Dot-grid canvas. Session nodes sit above the **orchestrator dock** and are placed from `Session.pos` **[package: node graph growing up from the dock]**.
- **Dock**: the focused project's orchestrator first (heavier border), then background orchestrators, as many as fit on one row (0–4), then "21 more projects", which opens the project switcher. Every orchestrator shows its three counts, so a background project that needs you is visible without switching.
- The canvas never squeezes nodes: below 704 × 320px it scrolls.
- **Edges** run from the orchestrator to each harness and from a harness to its subagents (1.5px; indigo while that agent is streaming). Terminals have no edge: they belong to the person, not to the orchestrator. Edges are decoration for assistive technology (the tree in Panel 2 carries the same structure).
- **Moving a node**: drag it, or focus it and press Alt+Arrow, or use its menu (Move Node ▸ Up, Down, Left, Right). Positions are stored as fractions of the canvas, so they hold at any window size and survive a relaunch. Each move is one undo step. **Reset Layout** (top leading corner, enabled once something has moved) puts the nodes back; it is also one undo step.
- **Arrow keys** move focus to the nearest node in that direction, across the nodes and the dock; Home and End go to the first and last of the group. Nodes and dock are one Tab stop each.
- There is no Fit control: because positions are fractions, the graph always fits its canvas.

### 4.2 Slim graph (one or more panes open)

- A column at the leading edge of the stage, **264px, 200–480px, own splitter** **[package]**, focused project only **[package]**.
- Sessions stack upward from the orchestrator at the base; subagents are indented under their harness. Below the orchestrator, a project selector keeps "switch orchestrators" available.
- Nodes whose pane is open are pressed and numbered.
- **Graph Focus** (Shift+Cmd+G / Ctrl+Shift+G) shows the full graph over the strip without closing panes; a line at the top says "2 panes hidden" with **Show Panes**.

### 4.3 Nodes

| Node | Shows | Click / Enter |
|---|---|---|
| Harness, subagent | Status glyph + name, live block, driver, PTY | Open or focus its pane |
| Terminal | Prompt glyph + name, "Ghostty", PTY | Open or focus its pane |
| Orchestrator (focused) | Project icon, name, three counts, "orchestrator", branch | Open the Board pane **[assumed, Step 1 question 1]** |
| Orchestrator (background) | Name, three counts, "running in background" | Focus that project |

Sizes: 152–240px wide; orchestrator min 224px. All text is real text (it scales and can be read by assistive technology).

### 4.4 States

| State | Content | Copy |
|---|---|---|
| First run | One card in the centre; no dock | "Add your first project" / as Panel 1 / **Add Project…** |
| Empty (also an inactive project) | Card in the centre; the dock stays | "No agents in this project" / "Spawn an agent to start work, or open a terminal in the project folder." / **Spawn Agent…** · **New Terminal** |
| Loading | Four node-sized skeletons | "Loading the graph" |
| Partial | Reconnected nodes normal; others with the Starting glyph | — |
| Error | Nodes stay, last-known status; opening panes still works (they show stale output) | — |
| Offline | Networked nodes read "Waiting for network" in place of the driver | — |
| Permission denied | Warning card; the dock stays so other projects are reachable | "Talos cannot read this folder" / "macOS has not given Talos access to ~/Developer/helios-web. Nothing is read until you allow it." / **Choose Folder Again…** · **How to Allow Access** |

The OS name in the message follows the platform ("Windows has not given…", "The system has not given…").

### 4.5 Scope card

A card at the top trailing corner of the full graph (254 × 110px): a three-option control **User / Org / Project** and the three counts in large type with their glyphs (red "need you", amber "running", green "completed") **[package]**. Each count is a button: **need you** reveals Panel 4 and focuses the oldest request; **running** reveals Panel 2 (with **All** when the scope is User or Org) and focuses the first running session; **completed** opens the Board and focuses the first card of Completed. The same scope and counts are in the status bar and under Project ▸ Scope. What **Org** aggregates is unknown **[question, Step 1 Q6]**; the prototype shows the all-projects total for both User and Org. The card is not shown in the slim graph, where the status bar carries the counts.

---

## 5. Pane strip and terminal panes — built P2 and P3

### 5.1 Layout

- Panes are full height, side by side, in the order opened. A new pane opens to the right of the focused pane **[package]**.
- Default width **392px** terminal, **680px** Board; min 280px, max 1200px **[package: ~390 / ~680]**.
- Each pane has a splitter on its trailing edge. Resizing one pane does not resize its neighbours; the strip scrolls horizontally inside centre stage **[package]**. The rails never move.
- The pane with keyboard focus has a 2px indigo top edge. Its number, PTY and size are in the status bar.

### 5.2 Pane header (the only part Talos draws)

`[n] [status] name   [driver] [pts/03] [118×42]        Interrupt · Clear · Detach · More`

- `cols × rows` is computed from the pane's real size and updates while dragging **[package]**.
- When the pane is narrow, whole badges drop out from the trailing side (never half a badge); the name truncates last; the four buttons always stay.
- A pane that belongs to another project than the focused one shows that project's name as the first badge.
- **More** menu and the header context menu: Move Pane Left · Move Pane Right · Reset Pane Width · Interrupt · Clear Pane · Detach Pane · End Session…

### 5.3 Pane body

An embedded Ghostty surface. Whatever is in it — the Claude Code or Codex interface, a shell prompt, a permission question — is drawn by that program, not by Talos. The prototype shows a few illustrative lines so the pane is not empty; it is not a terminal emulator.

**Keys.** A focused terminal receives every plain key and every Ctrl chord. Talos shortcuts use Cmd on macOS and Ctrl+Shift or Alt on Windows and Linux, so they never collide. On Windows and Linux, Ctrl+Z, Ctrl+Y and Ctrl+, reach Talos only when focus is outside a terminal.

### 5.4 Session states shown in a pane

| State | Header glyph | Strip under the header | Body |
|---|---|---|---|
| Attaching (first open) | — | — | Three skeleton lines for about 350ms: "Attaching to pts/03" |
| Starting harness **[package]** | Starting glyph | Spinner + "Starting Claude Code…" | Empty until the CLI draws |
| Running | Amber triangle, live block | — | CLI output |
| Waiting for approval | Red diamond | — | The CLI's own prompt; the same request is in Panel 4 |
| Idle | Grey ring | — | CLI prompt |
| Exited or crashed **[package]** | Red error glyph | "The process exited with code 1." + **Restart** | Last output stays |
| Core disconnected | unchanged | Plug icon + "Last known output. Input resumes when the core reconnects." | Shown in greyscale (colour removed, contrast kept); input disabled |
| Offline, networked agent | unchanged | "Waiting for network. Output shown may be out of date." | Normal; local shells are unaffected |

Restart returns the session to Starting, then Idle, with a toast: "test agent restarted". If it fails again the strip stays, with the new exit code.

### 5.5 Shell-level states

| State | Strip |
|---|---|
| First run, Empty, Loading | No panes shown. Saved panes are not discarded; they return when their sessions do. |
| Partial | Panes of sessions still reconnecting show the Starting strip. |
| Permission denied | Panes of the blocked project are hidden; panes of other projects stay. |

### 5.6 Destructive actions

| Action | Effect | Recovery |
|---|---|---|
| Detach Pane (Cmd+W / Ctrl+Shift+W) | Closes the view. The session keeps running and stays in Panel 2 and on the graph. | Toast "Detached zsh — The session keeps running. Open it again from the graph or Panel 2." with **Undo**; Cmd/Ctrl+Z. Focus moves to the neighbouring pane, or to the graph if none is left. |
| Clear Pane | Clears the scrollback view. | Not undoable; low cost. |
| Interrupt (Cmd+. / Ctrl+Shift+.) | Sends an interrupt to the program. | Not undoable. Status bar: "Interrupt sent to test agent". |
| End Session… | Stops the process, closes the PTY and the pane. | Confirmed first (section 13). |

### 5.7 Pane map and reordering

- **Pane map.** When the panes are wider than the strip, a 33px row appears above it with one chip per pane (number, status glyph, name; 24px high). The chip of the focused pane is outlined in indigo and marked as current. Clicking a chip, or Enter on it, scrolls to and focuses that pane. The row disappears again when the panes fit. **[assumed, Step 1 question 9]**
- **Reordering.** Drag a pane by its header; an indigo line shows where it will land; Esc cancels. The keyboard equivalent is Move Pane Left / Right (pane menu and command palette). One undo step either way.
- **Board width.** The board opens at 680px, or at the width of the strip when that is less (never below 560px), so its four columns are visible at once in the default window.

---

## 6. Board — built P3

### 6.1 Layout

A pane of 680px by default (see 5.7), one per project, opened with Cmd+B / Ctrl+Shift+B, from the project bar, by activating the focused orchestrator, or with `/kanban`. Four columns **[package]**: **Future Plans · Building · Review · Completed**, equal width (136px minimum), each scrolling on its own, each with a count. Below 560px of pane width (35rem, so it scales with text size) the columns become one column with four collapsible sections, so nothing is cut off. A bar above the columns shows the card count and **New Card**.

Card: tag, title (2 lines max), description (3 lines max), linked agent with its status glyph (a button that opens the agent's pane), a menu, and **Dispatch** on cards in Future Plans **[package: Dispatch spawns agent]**. All cards share one Tab stop; the buttons of the focused card follow it in the Tab order.

### 6.2 Behaviour

| Input | Result |
|---|---|
| Arrow keys | Move focus between cards and columns (mirrored in right-to-left). Home / End: first / last card of the column. |
| Drag a card, or focus it and press Alt+Arrow, or its menu ▸ Move To | Move within or between columns. The move is reported in the status bar and to assistive technology: "Moved to Review, position 2 of 5." Esc cancels a drag. |
| Enter or double-click on a card | Card dialog: title (required), description, tag, column, linked agent; **Save**, **Cancel**, **Delete Card**. Enter in a field saves. |
| Dispatch | Opens Spawn Agent prefilled with a name from the title and the card text as the first instruction; the card moves to Building and links the agent at once; if the agent fails to start the card returns to Future Plans. |
| N in the board, or **New Card** | The same dialog, empty; the new card goes to the top of the chosen column (Future Plans by default) and takes focus. |
| Delete or Backspace on a card | Delete (section 6.5). |
| Click the linked agent | Open that agent's pane. |

### 6.3 States

| State | Content | Copy |
|---|---|---|
| First run | Not reachable (no project) | — |
| Empty | One card in the centre of the board | "No plans yet" / "Add a card for the next thing to build, or type /plan in the router." / **New Card** |
| Empty column | A dashed drop area | "Drop a card here" |
| Loading | Skeleton cards in each column for about half a second the first time a board opens (the board is loaded when first shown, not at start-up) | "Loading the board" |
| Partial | Cards shown; linked-agent status reads "Connecting…" | — |
| Error | Cards visible and read-only; New Card and Dispatch disabled; the card dialog opens read-only | "The board is read-only until the core reconnects." |
| Offline | Fully editable (the board is local). An agent dispatched to a networked driver appears with "Waiting for network". | — |
| Permission denied | Hidden with the project's other panes | — |
| Success after a move | Status bar message, not a toast (a toast per Alt+Arrow press would be noise); Cmd/Ctrl+Z undoes | "Moved to Review, position 2 of 5." |
| Success after a delete | Toast with Undo | "Card deleted" / **Undo** |

### 6.4 Optimistic updates

Card moves, edits, additions and deletions apply at once. If the core rejects one, the board returns to how it was and a toast says so: "Could not move the card — The core did not accept the change, so the board is as it was before." (Prototype: Simulate ▸ Core Rejects the Next Change.) A rejected change is not added to the undo history.

### 6.5 Destructive actions

| Action | Confirmation | Recovery |
|---|---|---|
| Delete card | Only when a running or waiting agent is linked: "Delete “title”? Its agent, review agent, keeps running. You can undo the deletion." | Undo in the toast and Cmd/Ctrl+Z. |
| Move to Completed | None | Undo. |

---

## 7. Panel 3 — Event Bus — built P3

### 7.1 Layout

A reverse-chronological list **[package: EventBusItem { timestamp, projectId, agentId, message }]**. Row: time (`08:37:37 AM` in the locale's format, tabular figures), the agent (and the project, when **All** is chosen) as a small label, and the message on one line. A clipped message is available in full on hover, in the row's accessible text, and through Copy Message. Above the list: a filter field ("Filter events") and a **Current / All** project switch.

- **Virtualized**: the mock holds 600 events and the QA run loads 20,000 more; only the visible rows plus six either side are in the DOM (about 25 elements) **[package: 500+ events]**. The list is one Tab stop; Up, Down, Page Up, Page Down, Home and End move the active row.
- **Follows the newest event** while scrolled to the top. Scrolled away, the list keeps its place and a button appears, "12 new events", which returns to the top.
- Two-line rows of a fixed 44px in both densities, so positions can be computed without measuring.

### 7.2 Behaviour

Click or Enter on an event focuses its project and opens the agent's pane. Context menu: Open Agent Pane · Copy Message · Copy Link.

### 7.3 States

| State | Content | Copy |
|---|---|---|
| First run / Empty | Icon, title, text | "No events yet" / "Events appear here as orchestrators, agents and terminals do work." |
| Empty after filtering | Title, text and a button | "No events match “deploy”" / "The filter looks at the message, the agent and the project." / **Clear Filter** |
| Loading | 5 skeleton rows | "Loading events" |
| Partial | Events so far, with a last row "Loading earlier events…" | as shown |
| Error | Last-known events; a line above the list | "Paused. New events arrive when the core reconnects." |
| Offline | Normal; an event records the change | "Network lost. Networked agents paused." |
| Permission denied | Events of the blocked project are kept; no new ones arrive | — |

### 7.4 Destructive actions

None. The package has no "clear events" action, so there is none.

---

## 8. Panel 4 — Approvals & Rig Telemetry — built P2 and P3

### 8.1 Layout

Two sections under one header. The header's red count is the number of pending approvals in all projects and **stays visible when the panel or the rail is collapsed** **[package]**.

**Approvals.** One card per pending request **[package: ApprovalRequest { agentName, command, status, createdAt }]**, oldest first:

- Agent name with its glyph, project, and how long ago ("3 minutes ago").
- The command in full, in the monospaced face, wrapping; never truncated, because approving text you cannot see is the risk this panel exists to remove.
- The target: working directory and PTY.
- **Approve** (primary), **Deny** and **Open Pane**. The cards share one Tab stop: Up and Down move between cards, and the buttons of the focused card follow it in the Tab order.

Below the cards: **Approve All…** when two or more are pending. Decided requests collapse into a "Recent" list of one-line rows (approved or denied, by time).

**Rig telemetry.** A table with one row per agent of the focused project: name, tokens used (`64.3K`), and a context meter with its percentage, from `Session.tokensNum` and `Session.ctxPct`. The meter turns amber at 75% and red at 90%, each with a line of text under it ("79% used. Getting full." / "92% used. Nearly full."), so the warning does not depend on colour. What else "rig telemetry" should contain is unknown **[question Q3]**.

### 8.2 Behaviour

| Input | Result |
|---|---|
| Shift+Cmd+A / Ctrl+Shift+A (Next Approval) | Cycles through pending approvals: focuses the project, opens the agent's pane and reports "Approval 2 of 7: refactor agent in helios-web". (P2) |
| Approve / Deny | Applies at once (optimistic): the card moves into Recent and focus goes to the next card. If the core rejects it, the card returns and a toast says "Could not approve — The core did not accept the decision. The request from refactor agent is pending again." (Prototype: Simulate ▸ Core Rejects the Next Change.) |
| A / D on a focused card | Approve / Deny. Only when the card itself has focus. |

Panel 4 and the CLI's own prompt are two views of one request: answering in either resolves both. Whether Talos can answer every CLI's prompt is unknown **[question, handoff Q8]**; where it cannot, the card would show **Open Pane** only and say "Answer in the terminal" (not in the prototype, because it depends on that answer).

### 8.3 States

| State | Content | Copy |
|---|---|---|
| First run / Empty | Icon, title, text | "Nothing needs you" / "When an agent asks permission to run a command, it appears here." |
| Loading | 3 skeleton rows | "Loading approvals" |
| Partial | Cards as they arrive | — |
| Error | Cards visible; Approve and Deny disabled; A and D report why | "Decisions are paused until the core reconnects." |
| Offline | Approve and Deny work for local agents; networked ones are labelled | "Waiting for network" |
| Permission denied | Approvals of the blocked project stay answerable | — |
| Success after a decision | Row in Recent; no toast (the card's move is the feedback) | "Approved 14:02" |

### 8.4 Destructive actions

| Action | Confirmation | Undo |
|---|---|---|
| Approve, Deny | None; the full command and target are on the card | **No**. A command that has run cannot be recalled. |
| Approve All… | Dialog listing every command with its agent, project and directory. Cancel is focused. Title: "Approve all 7 commands?" Body: "Each command runs as soon as it is approved. This cannot be undone." Button: **Approve 7 Commands**. Requests of agents that are waiting for the network are left out. | **No** |

System notifications for approvals offer **Review** only, never Approve, and do not include the command text (native behaviour; the prototype has no system notifications).

---

## 9. Router prompt — built P2 and P3

### 9.1 Layout

A single-line field at the bottom of centre stage, up to 832px wide, centred, with a Send button. Cmd+L / Ctrl+Shift+L focuses it from anywhere. Placeholder: "Ask the router: @project, /command or !shell".

### 9.2 Behaviour **[package]**

| Typed | Meaning | Suggestions |
|---|---|---|
| plain text | A message to the focused project's orchestrator | — |
| `@name` | Address another project's orchestrator. `@name` alone focuses that project. | Projects, filtered as you type (up to 8) |
| `/plan` `/kanban` `/ghostty` `/spawn` `/approve-all` | Commands. `/plan text` adds a card to Future Plans **[assumed, question Q8]**, `/kanban` opens the Board, `/ghostty` a terminal, `/spawn [name]` the Spawn Agent dialog, `/approve-all` the Approve All confirmation. | The five commands with a one-line description |
| `!command` | A shell command | A line under the field naming the target before Enter: "Runs in helios-web · ~/Developer/helios-web · new terminal" |

Where a `!command` runs is not stated in the package **[question Q4]**. Default: a new terminal session in the focused project's folder, opened as a pane, so the command and its output are visible.

The field is a combobox. With suggestions open, Up and Down choose, Enter or Tab completes the word (it does not send), Esc closes them. Otherwise Enter sends; Up and Down recall earlier entries of this session (kept in memory only, at most 50); Esc clears the field, and Esc in an empty field returns focus to where it was. A problem with what was typed is shown in a line above the field and the text is kept.

### 9.3 States

| State | Behaviour | Copy |
|---|---|---|
| First run | Field enabled; sending reports why nothing happened | "Add a project first." |
| Empty | Works; plain text goes to the orchestrator | "Sent to the helios-web orchestrator." |
| Loading | Nothing is sent; the text is kept | "Waiting for the core…" |
| Error | Text is kept in the field | "Not available until the core reconnects." |
| Offline | The command is queued; the field clears; banner and status bar count the queue | "Queued. 2 commands will be sent when the connection returns." |
| Back online | The queue is sent in order; toast | "Sending 2 queued commands…" → "2 queued commands sent" |
| Permission denied | `!command` in the blocked project is refused | "Talos cannot run commands in a folder it cannot read." |
| Unknown command | Line above the field; the text is kept | "There is no /deploy command. Try /plan, /kanban, /ghostty, /spawn, /approve-all." |
| Unknown project | Line above the field | "There is no project named “x”." |

### 9.4 Destructive actions

`!commands` and `/approve-all` are the two risky inputs. `!commands` always show their target line first; `/approve-all` always opens the confirmation. Nothing sent can be undone.

---

## 10. Command palette — built P2

- Cmd+K / Ctrl+Shift+K, or the field in the title bar. A dialog 640px wide, 14% of the window height from the top, with a result list of at most 352px that scrolls; focus stays in the input and the list is driven with Up, Down, Enter, Esc.
- **Contents**: every enabled command with its shortcut, appearance choices, all projects, all sessions. Disabled commands are left out rather than shown greyed, so every result works.
- **The palette operates Talos; the router talks to orchestrators.** They are deliberately separate so a mistyped command can never reach a shell.

| State | Content | Copy |
|---|---|---|
| Empty query | Grouped: Commands, Appearance, Projects, Sessions | Placeholder: "Search commands, projects and sessions" |
| No match | Text | "No matches for “xyz”" / "Try a project name, an agent name, or a command such as “new terminal”." |
| Loading (slow source) | Spinner row | "Searching" |
| First run | Commands only | — |
| Error | Commands that need the core are absent | — |

---

## 11. Settings — built P2 and P3

A separate window on macOS, a dialog on Windows and Linux; the prototype shows a dialog with five tabs (Left and Right switch tabs; it reopens on the tab last used). Changes apply immediately and there is no Save or Cancel, so the only button is Close.

| Section | Controls | Built |
|---|---|---|
| Appearance | Theme (Light, Dark, High contrast), Density (Comfortable, Compact), Text size (100%, 125%, 150%), Reduced motion (Off, On) | P2 |
| Keyboard | The shortcut reference (also at Cmd+/ / Ctrl+Shift+/), generated from the command registry | P3 |
| Notifications | One switch per event: an agent asks for approval, an agent finishes, a session exits unexpectedly, the network is lost or restored. All off until allowed. The first switch turned on asks for permission and says why ("…when an agent is waiting for your approval while you work in another app"). | P3 (the system prompt is simulated) |
| Privacy | A plain statement of what is logged (app events, connection changes, errors) and what never is (terminal content, commands, prompts, file contents, approval details), and a button to reveal the log folder | P3 (reveal is simulated; the statement needs confirming, question Q9) |
| Updates | Check automatically (on/off), current version, Check Now | P3 |

Theme and text size default to the system's. The native builds follow the OS setting unless the person chooses otherwise.

States: Settings has no loading, empty or offline state of its own. **Permission denied** applies to Notifications: "Notifications are turned off for Talos. Turn them on in System Settings, under Notifications." with **Open System Settings** (wording per platform). **Error** applies to Updates, as a toast: "Could not check for updates — Talos will try again later." with **Retry** (shown when checking while offline or disconnected).

---

## 12. First run — built P2 and P3

Goal from Step 1: reach a live pane in under a minute.

1. **Welcome, in place.** No separate wizard window. Centre stage shows one card: "Add your first project" with the reason Talos is safe to try ("Nothing leaves your machine") and one primary button. The four panels show their short empty states, which also teaches what each is for.
2. **Add Project…** opens the system folder picker **[assumed, Step 1 question 7]**. On macOS and sandboxed Linux this is also the moment the OS grants folder access, so no separate permission prompt is needed. In the prototype a dialog with four sample folders stands in for the picker (two repositories, one folder that is not a repository, one the system protects) and says so.
3. **Project added.** The dock shows its orchestrator; the graph shows the Empty state with **Spawn Agent…** and **New Terminal**.
4. **First agent.** Spawn Agent (section 13). The pane opens at once in the Starting state.
5. **Notifications** are not requested here. The request comes with the first approval that arrives while Talos is in the background.

| Failure | Behaviour | Copy |
|---|---|---|
| Folder is not a Git repository | Inline in the picker's follow-up dialog; the folder is not added | "This folder is not a Git repository. Choose a repository, or run git init there first." |
| Folder access refused | The Permission denied state (4.4) | as 4.4 |
| No harness CLI found for the chosen driver | The Spawn dialog marks the driver (not in the prototype; depends on question Q5) | "Claude Code was not found on this machine. Install it, or choose another driver." |
| The folder is already a project | Inline in the dialog | "quill-editor is already a project." |

Whether Talos requires a Git repository, and how it finds harness CLIs, are project facts I do not have **[question Q5]**.

---

## 13. Dialogs and destructive actions

All dialogs: native `dialog` semantics, focus trapped, Esc cancels, focus returns to the control that opened them. Button order follows the platform: Cancel then the action on macOS and GNOME, the action then Cancel on Windows.

### 13.1 Spawn Agent — built P2

| Field | Rule | Copy |
|---|---|---|
| Name (required) | Must not be empty | Error: "Give the agent a name, for example “review agent”." |
| Driver | Claude Code, Codex CLI, rig local **[package / mock]** | — |
| First instruction (optional) | Free text | Hint: "Optional. You can also type into the agent once it starts." |

The dialog names where the agent will run: "In helios-web · ~/Developer/helios-web".

**Optimistic flow.** On Spawn Agent the dialog closes and the agent appears immediately — node, Panel 2 row and pane — in the Starting state. Success: toast "review agent is ready". Failure: the node, row and pane are removed again and a toast explains, with the entered values kept: "review agent could not start — The driver did not respond, so the agent was removed again. Your instruction was not sent." with **Retry**. (Prototype: name the agent "fail" to see this.)

### 13.2 End Session… — built P2

- Title: "End refactor agent?"
- Body: "The process is stopped and its PTY is closed. Unsaved work inside the session is lost. This cannot be undone."
- Detail line: `helios-web · pts/03`
- Buttons: **Cancel** (focused) · **End Session** (destructive style)
- After: toast "Ended refactor agent". Focus goes to the neighbouring pane or the graph. Any pending approval of that session is closed as denied.

### 13.3 Approve All…

Section 8.4.

### 13.4 Others

| Dialog | Purpose | Built |
|---|---|---|
| Keyboard Shortcuts | Generated from the command registry, so it cannot drift from the menus | P2 |
| About | Version and phase | P2 |
| Card details, Delete card | Section 6 | P3 |
| Add Project | System folder picker (simulated) | P3 |
| How to Allow Access | Three steps for the current platform (section 16 has the sources) | P3 |
| Release Notes | Sample text | P3 |

---

## 14. Open questions from this step

| # | Question | Default in force |
|---|---|---|
| Q1 | Do sessions keep running when the Talos window is closed or the app quits (do they live in the core/daemon)? | Yes. Closing needs no confirmation; reopening reattaches. If no, Quit gets a confirmation that counts running sessions. |
| Q2 | Is there a "Remove Project" action, and does it end the project's sessions? | Not in the prototype. |
| Q3 | What does "rig telemetry" contain beyond tokens and context use per agent (cost, model, latency, host load)? | Tokens and context only, from the `Session` model. |
| Q4 | Where does a router `!command` run: a new terminal session, an existing shell, or the orchestrator's own PTY? | A new terminal session in the focused project's folder, opened as a pane. |
| Q5 | Must a project be a Git repository, and how does Talos locate each harness CLI (PATH, a setting, bundled)? | Git repository required; CLI looked up on PATH; no path settings. |
| Q6 | Does `EventBusItem` have a type or severity? The model has none, so events cannot be filtered or coloured by kind. | No type; filter by text, project and agent only. |
| Q7 | When the focused project changes, should panes of the previous project stay open in the strip? | Yes, with a project badge in their header. |
| Q8 | What does `/plan` do? The package names the command but not its effect. | It adds a card to Future Plans in the focused project. |
| Q9 | What does Talos log, and does anything (telemetry, crash reports) leave the machine? The Privacy text and "Nothing leaves your machine" on the first-run card depend on it. | Local log of app events and errors only; nothing uploaded. |
| Q10 | Is Talos sandboxed (Mac App Store, Flatpak, MSIX)? The steps in "How to Allow Access" depend on it. | Generic steps per platform, with a note that they depend on packaging. |
| Q11 | Are board card order and graph node positions stored by the core (shared between machines) or per installation? | Per installation, with the layout. |

Earlier questions (Step 1 Q1–Q14, handoff Q1–Q12) still stand with their defaults.

---

## 15. Deviations from Step 1, and why

| Step 1 said | Now | Why |
|---|---|---|
| Focus order: graph → router → scope card → pane strip | graph → pane strip → router | The router sits under both the graph and the strip, so this is the visual order. |
| Slim graph: other projects as a switcher at the base | Unchanged, implemented as a selector under the orchestrator | — |
| Offline: "networked harnesses show an error state" | They show "Waiting for network" | Offline is not an error of the agent; red is reserved for "needs you". |

---

## 16. What phase 3 changed in this document, and why

| Earlier text | Now | Why |
|---|---|---|
| Crash banner: ended sessions in a Details dialog | Named in the banner itself | One fewer step to the information; the list is short. |
| Graph: Fit and Reset Layout | Reset Layout only | Node positions are fractions of the canvas, so there is nothing to fit. |
| Scope card: "running filters Panel 2" | Reveals Panel 2 and focuses the first running session | Panel 2 has no status filter in the package; adding one would be a new feature. |
| Board: toast with Undo after every move | Status bar message; toast with Undo only after a delete | A toast per Alt+Arrow press is noise. Undo is Cmd/Ctrl+Z either way. |
| Board: rejected change offers Try Again | No Try Again | Retrying blindly after the core refused is not useful; the reason should come from the core (unknown today). |
| Board: N starts editing a new card in place | N opens the card dialog | One editing surface for new and existing cards; required-field handling in one place. |
| Board pane: always 680px | 680px or the strip's width if less | At the default window the strip is about 600px; a 680px board would be cut off. |
| Event message: 2 lines | 1 line, full text on hover, in the accessible text and via Copy | A fixed 44px row is what makes the list virtualizable without measuring. |
| Panel 1 virtualized above 100 rows | Not virtualized in the prototype | 24 mock projects; the technique is shown in the Event Bus. |
| Rig telemetry: running agents only | All agents of the focused project | An idle agent's context use still matters before it is given more work. |

Platform steps in "How to Allow Access" follow the vendors' documentation: macOS, System Settings ▸ Privacy & Security ▸ Files & Folders ([Apple Support](https://support.apple.com/guide/mac-help/control-access-to-files-and-folders-on-mac-mchld5a35146/mac)); Windows, Settings ▸ Privacy & security ▸ File system, where desktop programs may not be listed ([Microsoft Support](https://support.microsoft.com/en-us/windows/privacy/windows-file-system-access-and-privacy)); sandboxed Linux, choosing the folder in the system file chooser is what grants access ([Flatpak documentation](https://docs.flatpak.org/en/latest/sandbox-permissions.html)).
