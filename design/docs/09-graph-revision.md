# Talos — Graph revision 2

Status: built in the prototype, waiting for the owner's approval.
Replaces: the graph parts of `03-screens-and-flows.md` (section 4) and the graph in prototype phases 2 and 3.
Source: the owner's note in `08-answer-sheet.md` ("change the way graph is viewed …"), recorded as D-102, R-GRAPH-01 to R-GRAPH-08 and OQ-06.

## 1. What changed

| Before | Now | Why |
|---|---|---|
| Nodes placed by hand on a canvas; the person could drag them | A tree that lays itself out: project, agents, sub-agents | The owner asked for a vertical tree. A tree has one correct layout, so dragging, Reset Layout and Move Node are removed. |
| Projects in the dock all one size, at most 4 shown | Every project that fits, at three sizes by state | The owner asked for active, passive and inactive projects at different sizes with the one in focus highlighted. |
| One level: the project's sessions | Two levels: the project, and one agent with what it did | The owner asked to zoom into an agent's actions in the graph and the panes. |
| Narrow column: a flat list with one indent | Narrow column: the same tree as an outline, with rails | One model in both widths. |
| Scope: User, Org, Project | Scope: All, Workspace, Project | "Org" is not part of Talos (D-009); workspaces are (OQ-05). |
| Arrow keys by position | Arrow keys by position, plus Home, End, typing a name, a named tree with levels | The owner asked for more accessibility. |
| Edges: colour only for live | Live edges are dashed and move; the node carries the live block too | Colour is never the only signal. |

Nothing else in the shell changed: the four panels, the pane strip, the board, the router and every screen state behave as approved.

## 2. Three views of one tree

| View | When | What it shows |
|---|---|---|
| Full | No pane is open, or Graph Focus is on | The tree of the project in focus, growing from the dock. The scope card in the top corner. |
| Outline | A pane is open | The same tree as an indented outline in a column beside the panes. Default 264, range 200 to 480, resizable by pointer and keyboard, width restored on launch (unchanged). |
| Agent | Show Activity | The column moves one level in: one agent, the agents above and below it, and the list of what it did. Its pane is beside the list. |

### 2.1 Full

- The dock is the row of projects. The tree grows away from it. **Default: the dock is at the bottom and the tree grows upward** (OQ-06). The test toolbar has a "Tree grows: Up / Down" switch so both can be compared; it is not a product setting.
- Levels are rows. Row gap 40 (`--tree-gap-y`), sibling gap 16 (`--tree-gap-x`). A parent is centred on its children.
- Agents come first in a row, then the person's terminals.
- The tree is slid sideways until it sits over the project in focus, as far as the canvas allows. A tree wider than the view scrolls; nodes are never squeezed.
- Canvas padding: 16 at the far side, 12 at the sides and by the dock.
- Reading and Tab order follow what is on screen: scope card, tree, dock (dock first when the tree grows down).

### 2.2 Outline

- One column. Each level is indented 20 (`--tree-indent`). Row gap 12.
- A rail leaves the parent 8 from its leading edge (`--tree-rail-inset`) and a 12 tick joins each agent. A live agent's tick is dashed.
- The project node is at the foot (at the head when the tree grows down), with the project switcher next to it (unchanged).

### 2.3 Agent

Top to bottom in the column:

1. Back button: chevron and the project's name. Label "Back to helios-web".
2. The agent among its lineage: the top-most ancestor, down to the agent's sub-agents. At most 40% of the column's height, then it scrolls. The agent has a 2px outline.
3. "ACTIVITY" and a count.
4. The list, newest first. It takes the rest of the height.

## 3. Projects at three sizes

| State | Means | Width | Shows | Second signal |
|---|---|---|---|---|
| In focus | The project you are working in | 240 (`--node-project-focus-w`) | Icon, name, the three counts; "in focus" and the branch | 2px indigo outline, raised shadow, `aria-current` |
| Passive | Not in focus, and at least one of its sessions is running, waiting for approval or starting | 176 (`--node-project-passive-w`) | Icon, name; the three counts on a second line | Counts are present; tooltip "name · running in background" |
| Inactive | Nothing is running | 120 (`--node-project-inactive-w`) | Small icon, name, one line | Dashed outline, sunken fill, secondary text; tooltip "name · inactive" |

- Order is the order of Panel 1 and never changes with state, so a project is always found in the same place relative to its neighbours.
- What fits is shown: passive projects are placed first, then inactive ones. The rest are behind "N more projects", which opens the project switcher (unchanged).
- Widths are in rem, so they grow with the system text size.
- Choosing a project brings it into focus; the keyboard stays on it. Choosing the one in focus opens its board (unchanged).

## 4. Agent and terminal nodes

- Width 176 (`--node-w`), two lines.
- Line 1: status glyph, name, the live block while output is streaming, and the Show Activity button (24 × 24).
- Line 2, agent: function, then driver. Example: "Refactor  Claude Code".
- Line 2, terminal: driver, then TTY. A terminal has no function and no Show Activity button.
- Its pane is open: ink outline and the pane number at the leading top corner. Its pane has the keyboard: indigo outline.
- Offline: line 2 reads "Waiting for network" (unchanged).

## 5. Edges

- Full view: a curve from the parent to each agent, 1.5 wide, drawn under the nodes and hidden from assistive technology.
- Live (the agent is streaming): indigo, dashed 6 / 6, moving from parent to child, one cycle in 900 ms. With reduced motion the dashes stay and do not move.
- Terminals have no edge: they belong to the person, not to the orchestrator (unchanged).

## 6. Interaction

| Action | Pointer | Keyboard | Also in |
|---|---|---|---|
| Open or focus an agent's pane | Click the node | Enter or Space on the node | Node menu, Panel 2 |
| Show what an agent did | The button on the node | Shift+Cmd+E (Ctrl+Shift+E on Windows and Linux) on the node, or anywhere while its pane has the keyboard | Node menu, View menu, command palette, the button in the stage bar |
| Go back to the project | Back button | Escape in the column, or the same shortcut | View menu, stage bar |
| Move between nodes | — | Arrow keys go to the nearest node in that direction, across the tree and the dock. Home and End: first and last node. Type the start of a name to go to it. | — |
| Bring a project into focus | Click it in the dock | Enter on it | Panel 1, project switcher |
| Node menu | Right-click | Shift+F10, the menu key, or Ctrl+Return | — |

- The tree is one Tab stop. The dock is one Tab stop.
- Pressing Up or Down always finds something on that side if anything is there, so no node is a dead end.
- The Show Activity button on a node is for the pointer. It is hidden from assistive technology and is not a Tab stop, because the same command is on the keyboard, in the node's menu and on a focusable button in the stage bar. Nesting a button inside a tree item would be invalid.

## 7. Show Activity

- Opens the agent's pane if it is closed, focuses it if it is open, and moves the column to the agent.
- Keyboard focus goes to the list. The status bar announces "Showing activity of refactor agent. 19 actions."
- Going back returns the keyboard to the agent's node and announces "Showing helios-web."
- The level is remembered across launches. It ends when the agent's pane is detached, the session ends, or another project comes into focus.
- Graph Focus (the full graph with panes hidden) always shows the project.

### 7.1 A row

44 high (`--event-row-h`, the same as the Event Bus, so the list is virtualized the same way).

| Part | Content |
|---|---|
| Glyph | The result: completed, error, waiting for approval, running |
| Line 1 | What was done, then the time at the trailing edge |
| Line 2 | The detail (command, path, tool call) in the mono face, one line, full text in a tooltip |

Kinds: Ran a command, Edited a file, Read a file, Called a tool, Asked for approval, Started a sub-agent, Replied.

The list is a listbox and one Tab stop. Up, Down, Page Up, Page Down, Home, End move the active row. Enter or a click shows that moment in the pane. The row menu has Show in Pane and Copy Detail.

### 7.2 Show in Pane

The pane shows a notice "Output from 02:55:50 PM" with a "Back to Live" button, and the terminal at that point. Keyboard focus stays in the list so the next row is one key away. "Back to Live" returns to live output and puts the keyboard in the terminal.

In the prototype the terminal content is a stand-in. In the product this needs the history feature (R-GRAPH-04, M5); until then the list works and the row's action is "Open Pane".

### 7.3 States

| State | What the list shows |
|---|---|
| Has actions | The list |
| No actions yet | "No activity yet. Actions appear here as the agent works." |
| The CLI reports nothing | "This CLI does not report its actions. Its output is in the pane." No list. Focus goes to Back. |
| Partial | The latest 12 and "Showing the latest 12. Older actions are loading." |
| Core disconnected | The list stays, with "Paused. New actions arrive when the core reconnects." |
| Offline | No change: the list is local. |
| Terminal | Not offered. The command says "A terminal has no activity list. Its output is in the pane." |

## 8. Scope card

All, Workspace, Project. The three counts (need you, running, completed) are for the chosen level and lead to the same places as before. Workspace counts the projects in the workspace of the project in focus; the workspace's name is in the option's tooltip and in the group's accessible name. A layout saved with "User" opens as All, with "Org" as Workspace.

## 9. Motion

| What | Motion | Duration | Easing |
|---|---|---|---|
| The layout changes (a project comes into focus, a pane opens, a session starts or ends) | Nodes that are in both layouts glide to their new place; new nodes fade in; edges return after the nodes arrive | 220 ms (`--duration-slow`) | `--ease-standard` |
| Between project and agent | The new view fades in and rises 8 (`--motion-distance-md`) | 220 ms | `--ease-out` |
| Live edge | Dashes travel from parent to child | 900 ms per cycle (`--duration-flow`) | linear |
| Hover, selection | Outline and shadow | 80 ms (`--duration-fast`) | `--ease-standard` |

With reduced motion every duration is 0: nothing glides, fades or travels. Only transforms and opacity are animated.

## 10. Accessibility

1. The graph is a tree to assistive technology: each node is a tree item with its level, its position among its siblings and the size of that set.
2. A node's name is read as one sentence: name, function, status, driver; then "streaming output", "sub-agent of …", "open in pane N" when they apply. A project: name, "project", its state, its three counts.
3. The tree carries a hint for keyboard use, including the Show Activity shortcut for the current platform.
4. Selected means the pane is open; current means the pane has the keyboard. Both are exposed, not only drawn.
5. Edges and rails are decoration. The relationships they draw are in the levels and in the names.
6. Nothing depends on colour: status has a glyph, live has the block and a dashed edge, project state has an outline style and its content, results in the activity list have a glyph and a spoken result.
7. Nothing depends on size: see section 3.
8. Every pointer action has a keyboard path (section 6). No drag is left in the graph.
9. Targets are at least 24 × 24.
10. Focus is never lost: it moves to the list on Show Activity, back to the node on return, and stays on a project when it comes into focus.
11. A focused node is scrolled into view.
12. Changes of level and "Show in Pane" are announced through the status bar's live region.
13. Text size: widths are in rem and the layout is done by the browser, so the tree reflows at 125% and 150%. Right-to-left mirrors the tree, the outline's rails and the edges.
14. Panel 2 remains the plain list of the same sessions for anyone who prefers a list to a graph.

Not tested: screen readers, Safari, Firefox, real Windows contrast themes. The native apps must be tested with VoiceOver, Narrator and Orca.

## 11. Screen states

| State | Graph |
|---|---|
| Success | As above |
| First run | Unchanged: "Add your first project" |
| Empty project | Unchanged message, with the dock under it |
| Loading | Unchanged skeleton |
| Partial | Sessions that are still starting show "Starting"; the activity list shows the latest 12 |
| Core disconnected | The tree stays; the activity list says it is paused |
| Offline | Networked agents read "Waiting for network" |
| Folder access denied | Unchanged message, with the dock under it |

## 12. Tokens

Added to `tokens.css`:

| Token | Value | Use |
|---|---|---|
| `--node-w` | 11rem (176) | Agent and terminal nodes |
| `--node-project-focus-w` | 15rem (240) | Project in focus |
| `--node-project-passive-w` | 11rem (176) | Passive project |
| `--node-project-inactive-w` | 7.5rem (120) | Inactive project |
| `--node-action-size` | `--control-h-sm` (24) | Show Activity button |
| `--tree-gap-x` | `--space-4` (16) | Between siblings |
| `--tree-gap-y` | `--space-10` (40) | Between levels |
| `--tree-indent` | `--space-5` (20) | Per level in the outline |
| `--tree-rail-inset` | `--space-2` (8) | Where a rail leaves its parent |
| `--graph-edge-dash` | 6px | Dash and gap of a live edge |
| `--activity-glyph-w` | 1rem (16) | Result glyph column |
| `--duration-flow` | 900ms | One cycle of a live edge |

Removed: `--dock-slot-w`. No colour was added; contrast results are unchanged.

## 13. Removed

- Dragging a node, Alt+Arrow on a node, the node menu's Move Node, the Reset Layout button, and the stored node positions.
- The "User" and "Org" scope levels.
- The limit of four background projects in the dock.

## 14. Decisions

| Decision | Reason |
|---|---|
| The tree lays itself out; no dragging | A vertical tree was asked for. A hand-moved tree stops being a tree, and it removes a drag that needed a keyboard twin. |
| Layout by nested flex boxes, edges drawn from measurements | The tree follows text size, density and direction without layout code. Natively this is a custom layout pass with the same rules: row per level, parent centred on its children. |
| Projects keep Panel 1 order | A stable place matters more than centring the one in focus. The tree slides over it instead. |
| Show Activity is a second action, not the click | A click opens the pane, as approved. Seeing what an agent did is a different intent and should not replace the outline every time a pane gets focus. |
| The activity is a list in the column, not more nodes | Hundreds of actions do not fit a canvas; a virtualized list stays fast and readable, and it sits next to the pane it describes. |
| The list reuses the Event Bus row | One row component, one virtualization, one set of keys to learn. |
| "Show Activity", not "Zoom" | macOS already has Window › Zoom. |
| The agent view shows the lineage, not the whole project | Leaves the height for the list, and still shows where the agent sits. |

## 15. Open for the owner

1. **Which way the tree grows.** Built: upward from the dock. Try the other with the test toolbar. (OQ-06)
2. **When a project counts as passive.** Built: at least one session running, waiting for approval or starting. An alternative is "has any open session".
3. **Where activity comes from.** Built on the assumption that the CLI's hooks report each action; a CLI without hooks gets the message in 7.3. Which CLIs have hooks is a spike (T-005).
4. **Your other corrections** to functionality, UX, animation and accessibility that are not in the note this was built from.

## 16. For the build agents

| Requirement | Covered by |
|---|---|
| R-GRAPH-01 vertical tree | Sections 2 and 5 |
| R-GRAPH-02 three sizes | Section 3 |
| R-GRAPH-03 narrow column | Section 2.2 (width rules unchanged) |
| R-GRAPH-04 zoom into an agent | Section 7 |
| R-GRAPH-05 node content | Section 4 |
| R-GRAPH-06 keyboard and names | Sections 6 and 10 |
| R-GRAPH-07 motion | Section 9 |
| R-GRAPH-08 scope card | Section 8 |

In the prototype: `js/app.js` section 7 (markup of the three views), `js/screens/graph.js` (edges, keys, activity list, motion), `css/screens.css` section 5 (tree, outline, agent view), `css/components.css` section 27 (node and project sizes). Checks: `tools/qa-phase3.js`, the block "graph (revision 2)", and `tools/qa-phase1.js`, "Graph pieces".
