# Talos — Step 6: Self-review

Review of the prototype in `fable/prototype/` after phase 3, against the five checks in the brief. Every result below comes from a run made after the last change to the files it covers (the showcase was extended after the review, and its checks were re-run). Where something was not checked, it says so.

## 0. What was run

| Check | Command (from `fable/`) | Result |
|---|---|---|
| Screens | `node tools/qa-phase3.js` | 166 of 166 pass |
| App shell | `node tools/qa-phase2.js` | 121 of 121 pass |
| Components and showcase | `node tools/qa-phase1.js` | 95 of 95 pass |
| Hard-coded values | `node tools/lint-tokens.js` | None in `base.css`, `components.css`, `app.css`, `screens.css` |
| Contrast | `node tools/contrast-check.js` | 146 colour pairs, 0 failing, in each of light, dark and high contrast |

All behaviour checks ran in headless Chrome on macOS. Nothing was run in Safari or Firefox, with a screen reader, on Windows or Linux, or on a real HiDPI or multi-monitor setup.

---

## 1. Every screen has all its states

"Yes" means the state has its own content or behaviour in the prototype. "Normal" means the screen deliberately looks the same as usual in that state, with the reason in the specification section named in the last column. Switch states from the test toolbar (Ctrl+`).

| Screen | First run | Empty | Loading | Partial | Error | Offline | Permission denied | Success | Spec |
|---|---|---|---|---|---|---|---|---|---|
| Window and shell | Yes | Yes | Yes | Yes | Banner, Retry with backoff | Banner, queue count | Banner | Normal | 1.4 |
| Panel 1 — Projects | Call to action | Same as first run | 6 skeleton rows | "–" for counts not reported | Last-known rows, dimmed counts | Normal | Lock and "No folder access" | Normal | 2.3 |
| Panel 2 — Agents & PTYs | Text | Text and 2 buttons | 4 skeleton rows | "Starting…" rows, "Connecting to 3 more sessions…" | Last-known; Interrupt and End disabled | "Waiting for network" | Lock and explanation | Normal | 3.3 |
| Graph and scope card | Card, no dock | Card, dock stays | 4 skeletons | Starting glyphs | Last-known status | "Waiting for network" | Warning card, 2 recovery buttons | Normal | 4.4 |
| Pane strip and terminal panes | No panes | No panes | No panes | Starting strip | Stale output, greyscale | Per-session line | Blocked project's panes hidden | Normal | 5.4, 5.5 |
| Board | Not reachable (no project) | Card and New Card | Skeleton cards, 450ms | "Connecting…" on linked agents | Read-only, with the reason | Normal (the board is local) | Hidden with the project | Status-bar message; Undo toast on delete | 6.3 |
| Panel 3 — Event Bus | Text | Text; separate "no match" with Clear Filter | 5 skeleton rows | "Loading earlier events…" | "Paused…" line | Normal | Normal (events kept) | Normal | 7.3 |
| Panel 4 — Approvals & telemetry | Text | "Nothing needs you" | 3 skeleton rows | Cards as they arrive | Approve and Deny disabled, with the reason | Networked ones labelled | Normal (still answerable) | Row in Recent | 8.3 |
| Router | "Add a project first." | Works | "Waiting for the core…" | Works | Text kept, reason shown | Queued, counted | `!command` refused | Line above the field | 9.3 |
| Command palette | Commands only | No-match text | Spinner row | Normal | Core commands left out | Normal | Normal | Closes, runs | 10 |
| Settings | Normal | None | None | None | Toast on a failed update check | None | Notifications banner | Applies at once | 11 |
| Add Project and Spawn | Entry point of first run | None | Starting state in the pane | None | 3 inline refusals; failed start rolls back | None | Protected folder leads to the denied state | Toast, focus on the new project | 12, 13 |

How this was verified: the QA run switches to each of the eight states with a board and a terminal open and asserts no script errors and no overflow; it asserts specific behaviour for first run (2.3, 4.4, 9.3, 12), error (board read-only, approvals not decidable, router text kept), loading (router, board skeleton), permission denied (help steps for macOS and Windows, choosing the folder again restores access, `!command` refused) and offline (queue). The remaining cells were checked by eye in screenshots, not by assertion.

**Limit:** the Screen state selector sets one state for the whole window. Real combinations (offline while one project is denied) are not simulated.

---

## 2. Every interactive element is reachable by keyboard

Passing checks: every roving group has exactly one Tab stop; every control and group has an accessible name; no duplicate ids; all targets are at least 24 × 24 CSS px; closing a dialog or menu with Esc returns focus (checked for the card dialog, Settings, menus and context menus); focus stays on a moved node or card, and moves to a neighbour after a delete.

| Pointer action | Keyboard path |
|---|---|
| Drag a splitter | Arrow keys on the splitter, 16px a press (64px with Shift); Home and End go to the limits; Enter resets |
| Drag a graph node | Alt+Arrow, or Move Node in the node's menu |
| Drag a board card | Alt+Arrow, or Move To in the card's menu |
| Drag a pane header | Move Pane Left / Right (menu, palette, shortcut) |
| Right-click | Shift+F10, the Menu key or Ctrl+Return on the same element |
| Hover-only content | One case: the full text of a cut-off event message is in a hover tooltip. From the keyboard the same text is reached with Copy Message in the row's menu. |
| Click a scope count | The counts are buttons |
| Click "N new events" | It is a button in the Tab order |

Known keyboard limits:

1. Splitters have no single-click pointer alternative to dragging other than double-click to reset and the collapse buttons. WCAG 2.5.7 (dragging) is met for nodes, cards and panes through menus; for splitters it relies on those two and on the keyboard.
2. Alt+Left and Alt+Right are Back and Forward in browsers on Windows and Linux. The prototype takes them only while a node or card has focus. This needs a decision before the native port (handoff 12.4).
3. A, D and N are single-letter keys. They act only while a card or the board has focus and never in a text field, which is the condition WCAG 2.1.4 asks for; they cannot yet be remapped or turned off.
4. Screen-reader output was not tested. Roles, names and live regions are in place, but what VoiceOver, Narrator and Orca actually announce is unverified.

---

## 3. Contrast passes in all themes

146 foreground/background pairs are computed from `tokens.css` in each theme: 0 failures. Text pairs are held to 4.5:1; borders of controls, focus rings, status glyphs and other non-text marks to 3:1.

Not covered by the calculation:

- Text over the translucent macOS materials is computed against the opaque fallback colour, not against whatever is behind the window.
- Terminal content is Ghostty's and follows the user's Ghostty theme (handoff question 9), so Talos cannot guarantee its contrast.
- The high-contrast theme is a dark theme only (handoff question 1). Real Windows contrast themes (`forced-colors`) have rules in the CSS but were not rendered on Windows.

---

## 4. No inconsistent spacing, colour or typography values

- `lint-tokens.js` finds no literal colour, size, font, radius, shadow, duration or z-index in the four component stylesheets. Every value is a `var(--…)` from `tokens.css` (508 declarations).
- Phase 3 added 25 tokens in one new section (15, "Screens").
- JavaScript sets no colours or fonts. It sets sizes only where they are computed (pane widths, node positions as fractions, virtual-list offsets).
- Exceptions, all inside `tokens.css` by design: raw values appear only where tokens are defined. Media-query breakpoints cannot use variables, so the narrow-board switch is done in JavaScript from `--board-narrow-w`.

One inconsistency remains: event rows are a fixed 44px (`--event-row-h`) in both densities, because virtualization needs one known height. Compact density therefore does not tighten the Event Bus.

---

## 5. Nothing contradicts the context package

Checked against the items marked **[package]** in `01-discovery-and-strategy.md` and `03-screens-and-flows.md` (the package's own statements as recorded in those documents).

| Package statement | In the prototype |
|---|---|
| The four outer panels never move; they only collapse and expand, per panel and per rail | Held. Collapse to a header, rail to a 40px bar. |
| Panel 4's pending count stays visible when collapsed | Held. |
| Panel 1: state, repo/branch, PTY count, task progress | Held. |
| Panel 2: Current / All, status, driver, PTY device, open-pane state | Held. |
| Full graph grows upward from the orchestrator dock; slim graph shows the focused project vertically, resizable | Held (264px, 200–480px). |
| Panes open to the right of the focused pane; splitter resizes the pane and updates cols × rows; strip scrolls inside centre stage | Held. |
| Board with four columns | Held: Future Plans, Building, Review, Completed. |
| Router: `@project`, `/commands`, `!commands` | Held. |
| Layout persisted in the `MuxLayoutState` shape | Held, in `localStorage`. |

Departures from the package, each made on your instruction:

1. The package said macOS only with SwiftUI. Your correction made it native on three platforms (Liquid Glass, WinUI 3, native Linux), so the prototype has three title-bar and menu conventions.
2. The package described harness panes with a TUI / Raw toggle. Your correction (native CLIs, Ghostty packaged) removed it; Talos draws only the pane header.
3. The visual design does not follow `talos-mock.html` or the two wireframes, per "the previous design is not the standard to follow".

Additions beyond the package, all small and all listed as assumptions or questions rather than facts: the pane map, Reset Layout, the scope card's counts acting as buttons, the Recent list under approvals, Settings ▸ Notifications / Privacy / Updates, and the effect of `/plan`. Panels 3 and 4 keep the roles the package called provisional ("confirm final widget scope").

**Limit of this check:** I compared against the package items recorded in the two documents, not against a fresh line-by-line reading of the package text.

---

## 6. Risks

| # | Risk | Effect | Mitigation |
|---|---|---|---|
| 1 | Approvals in Panel 4 assume Talos can read and answer every CLI's permission prompt | If a CLI cannot be answered from outside, Approve and Deny are wrong for it | Handoff question 8. The fallback ("Answer in the terminal", which opens the pane) is specified but not built. |
| 2 | Privacy copy states what is logged and that nothing leaves the machine | False statements if the core logs more or sends crash reports | Question Q9; the text is in `strings.js` and changes in one place. |
| 3 | Embedding Ghostty per pane on three toolkits | Pane resize, focus and drag-to-reorder may behave differently from the browser simulation | The prototype only draws the header; test early with a real embedded surface. |
| 4 | The Event Bus was tested to 20,000 rows in a browser | Native list performance is unmeasured | Use each toolkit's virtualized list; keep the fixed row height. |
| 5 | Only Chrome was used | Layout or focus differences elsewhere are unknown | Open `index.html` in Safari and Firefox before sign-off; the checklist is in the delivery message. |
| 6 | Accessibility is verified structurally, not with assistive technology | Announcements may be noisy or missing | Screen-reader pass on each platform during the native build. |
| 7 | Simulated permission flows are generic | Steps differ if the app is sandboxed | Question Q10. |

---

## 7. Open questions

The complete list is in `prototype/HANDOFF.md` section 10 (23 items, each with the default in force). The ones that would change screens already built:

1. Do sessions survive closing the window or quitting? (Decides whether Quit needs a confirmation.)
2. Can Panel 4 answer every CLI's prompt, and how is harness state read?
3. What does `/plan` do?
4. What is logged, and does anything leave the machine?
5. Is Talos sandboxed, and in which package formats?
6. Where does a router `!command` run?
7. Must a project be a Git repository, and how are harness CLIs found?
8. What does rig telemetry contain beyond tokens and context use?
9. Is there a Remove Project action?
10. Are card order and node positions stored by the core or per installation?
11. Are Event Bus and Approvals & Rig Telemetry the final roles of Panels 3 and 4?

---

## 8. Trade-offs

| Decision | Gained | Given up |
|---|---|---|
| Views inside `index.html`, not `screens/*.html` | Works from `file://` with no server | One larger page; screens cannot be opened alone |
| Fixed-height event rows, one line per message | Virtualization that stays bounded at 20,000 events | Long messages are cut (full text in the tooltip and through Copy Message); no density change |
| Panel 1 is not virtualized | Simple grouped listbox with correct semantics | Would need work beyond a few hundred projects (24 in the mock) |
| Approvals and Dispatch are not undoable | Undo never implies recalling a command an agent has already run | A wrong Approve cannot be taken back; Approve All therefore asks first |
| A rejected change rolls back with a toast and no Try Again | No hidden retry of something the core refused | The person repeats the action by hand |
| Board moves report in the status bar, deletes in a toast | No toast per key press | A move's confirmation is quieter |
| One state selector for the whole window | Every state reachable in one click | No mixed states |
| Sessions reset on reload; cards, added projects, node positions and preferences persist | Reload always returns to a known set of agents | "Last session" covers layout and data, not running processes |
| macOS window controls, materials and system dialogs are stand-ins | The layout can be judged in a browser | They are not what the native toolkits will draw |
| English strings shown in RTL | Layout mirroring can be tested now | Bidi artefacts such as "cards 30" until a real RTL locale exists |
| Org scope shows the same numbers as User scope | The control is testable | The mock has one organisation |

---

## 9. Known gaps

1. Closed after the review: `showcase.html` now has a "Screen pieces" section with the approval card, board card, scope card and event row in every state (18 added checks, handoff 12.6).
2. Not built because they depend on open questions: the "Answer in the terminal" approval variant (question 2 above) and the "CLI not found" error in the Spawn dialog (question 7).
3. Single-letter shortcuts cannot be remapped or turned off.
4. Combined states are not simulated.
