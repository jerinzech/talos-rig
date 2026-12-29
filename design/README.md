# Design reference

Everything from the design phase: an interactive HTML prototype, the design tokens, the component showcase, the screen specification, the handoff notes and the tools that check them.

**This is a reference, not code to port.** Take layout, sizes, states, keyboard behaviour, wording and token values from it. Build the interface natively on each platform (D-103).

## What is here

| Path | What it is |
|---|---|
| `prototype/index.html` | The app prototype. Open it in a browser; no server or network needed. Ctrl+` opens a toolbar that switches theme, density, direction, state, motion and text size. |
| `prototype/showcase.html` | Every component and screen piece in every state. |
| `prototype/css/tokens.css` | The design tokens: the single source for colour roles, spacing, type, radii, elevation, motion. |
| `prototype/HANDOFF.md` | How the prototype is built, the token tables, native mapping notes, what is simulated. |
| `docs/01-discovery-and-strategy.md` | Personas (assumptions), information architecture, navigation model. |
| `docs/03-screens-and-flows.md` | Every screen: layout, resizing, the eight states, destructive actions, wording. |
| `docs/06-self-review.md` | What was checked, risks, trade-offs. |
| `docs/09-graph-revision.md` | Graph revision 2: the tree, three project sizes, Show Activity, keyboard, screen-reader names, motion, states, tokens. Replaces `docs/03` section 4. |
| `docs/07-context-additions.md`, `docs/08-answer-sheet.md` | The features added after the prototype and the owner's answers. Source of `docs/DECISIONS.md`. |
| `tools/` | Automated checks of the prototype (Node and Chrome): `qa-phase1.js`, `qa-phase2.js`, `qa-phase3.js`, `lint-tokens.js`, `contrast-check.js`. |

Paths inside these documents that begin with `fable/` refer to this folder: read `fable/prototype` as `design/prototype`, and `fable/docs` as `design/docs`.

## What is current, and what is not

| Area | Status | Follow |
|---|---|---|
| Tokens, components, themes, density | Current | `prototype/css/tokens.css`, `showcase.html` |
| Window, rails, four panels, collapse rules | Current | `docs/03` section 1 |
| Panels 1 to 4 | Current | `docs/03` sections 2, 3, 7, 8 |
| Pane strip, pane header, pane map | Current | `docs/03` section 5 |
| Board and dispatch | Current | `docs/03` section 6 |
| Router, command palette | Current | `docs/03` sections 9, 10 |
| States, destructive actions, wording | Current | `docs/03` section 0 and each screen |
| Keyboard model | Current | `prototype/HANDOFF.md` sections 11 and 12 |
| **Graph** | **Revised (revision 2), waiting for the owner's approval** (OQ-06): vertical tree, projects at three sizes by state, Show Activity for one agent, no dragging. Built in the prototype. `docs/03` section 4 is history only. | `docs/09-graph-revision.md`, `docs/REQUIREMENTS.md` section 3 |
| **Scope card** | **Revised with the graph:** levels are All, Workspace, Project (D-009, OQ-05). The prototype's workspaces are sample data; real ones arrive with T-055. | `docs/09-graph-revision.md` section 8, R-GRAPH-08 |
| **Privacy wording** | **Changed:** the text in Settings and on the first-run card must follow D-091. | `docs/DECISIONS.md` |
| **Pane header** | **Addition:** shows the agent's function (D-040). | T-032 |
| Simulated title bars, system dialogs, folder picker, permission prompts | Stand-ins only | Use the real system ones |

## Not designed yet

Each of these gets a design step inside its task, approved by the owner, before it is built:

| Feature | Task |
|---|---|
| Functions and providers in Settings; function on Spawn | T-032 |
| Setup check | T-036 |
| Approval rules | T-038 |
| Stop everything | T-039 |
| Worktree choice on Spawn | T-042 |
| Review pane | T-043 |
| Briefs and project memory | T-046 |
| Overhead meter, local model settings | T-047 |
| Cost and budgets | T-050 |
| History and search | T-051 |
| Conflict warnings | T-053 |
| Archive | T-054 |
| Workspaces | T-055 |

New designs are written as `design/docs/NN-name.md` and, where it helps, added to the prototype, using only existing tokens and components. A new token needs a reason in the design document.

## What the checks covered

The prototype's automated checks ran in headless Chrome only. Not tested: screen readers, Safari, Firefox, real Windows contrast themes, HiDPI and multi-monitor. The native apps must be tested for all of these themselves.
