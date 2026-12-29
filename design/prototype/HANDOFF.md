# Talos prototype — handoff

This file guides the later native builds. It grows with each phase.

**Targets (corrected 2026-12-29).** Talos is native on three platforms and shares the Rust core (`crates/talos-rig-core`):

| Platform | UI | Look |
|---|---|---|
| macOS | SwiftUI / AppKit (`apps/TalosMac`) | Liquid Glass |
| Windows | WinUI 3 | Windows 11 (Fluent) |
| Linux | GTK 4 + libadwaita (assumed; open question 6) | Adwaita |

Two more facts shape everything below. Every terminal is an embedded **Ghostty** surface. Agent harnesses are **their own CLIs** running in those terminals, as in Herdr, so Talos draws nothing inside a terminal.

The prototype is deliberately not a replica of any of the three looks. It specifies structure, states, behaviour, copy and the Talos-owned visuals. Section 9 says what maps to which native control.

| Phase | Scope | Status |
|---|---|---|
| 1 | Design tokens, base styles, components, showcase | Approved |
| 2 | App shell (`index.html`): simulated window, title bar and menus per platform, rails and panels, centre stage frame, pane strip, router bar, status bar, shell-level states | Approved |
| 3 | Screens: graph (edges, moving nodes, scope card), pane map and pane reordering, board, panels 1–4, router, settings, first run and Add Project | Approved |
| 4 | Graph revision 2: the graph as a tree, projects at three sizes, Show Activity, scope All / Workspace / Project (section 13; `fable/docs/09-graph-revision.md`) | Waiting for approval |

Related documents: `fable/docs/01-discovery-and-strategy.md` (personas, information architecture, navigation, desktop patterns), `fable/docs/03-screens-and-flows.md` (every screen: layout, resizing, the eight states, destructive actions, microcopy) and `fable/docs/06-self-review.md` (the Step 6 review: what was checked, risks, open questions, trade-offs).

---

## 1. How to run

- Open `fable/prototype/index.html` (the app) or `fable/prototype/showcase.html` (the component library) directly in a browser. No server, no build, no network.
- Toggle the test toolbar with **Ctrl + `** (backtick).
- Any combination is linkable: `showcase.html?platform=windows&theme=dark&density=compact&direction=rtl&scale=125&motion=reduced&state=offline&toolbar=1`.
- Settings persist in `localStorage` under `talos.prototype.settings.v1`. "Reset" in the toolbar clears them.
- The app's layout persists under `talos.prototype.session.v1` (and `talos.prototype.split.*` for rail and panel sizes). **Simulate ▸ Clear Saved Layout and Reload**, in the dashed bar above the window, starts fresh.
- Deep links (read only): `index.html#/project/p3`, `index.html#/session/s2`.

The **Platform** setting defaults to the OS you open the page on. It changes shortcut labels, dialog button order, the system font stack, the type ramp and corner radii. A platform's font only appears if it is installed on your machine.

Tested in Chrome (headless, automated) on macOS. Uses only standards that current Safari and Firefox also support: `<dialog>`, the Popover API, `:focus-visible`, CSS logical properties, `:not()` selector lists.

## 2. Files

```
fable/
├── docs/
│   ├── 01-discovery-and-strategy.md
│   ├── 03-screens-and-flows.md
│   └── 06-self-review.md
├── prototype/
│   ├── index.html             the app: shell (phase 2) and screens (phase 3)
│   ├── showcase.html          every component, every state, every theme
│   ├── HANDOFF.md             this file
│   ├── css/
│   │   ├── tokens.css         all design tokens (the only place values live)
│   │   ├── base.css           reset, typography, focus, icons, layout primitives
│   │   ├── components.css     29 components, all states
│   │   ├── app.css            layout of index.html only: window, title bar, rails,
│   │   │                      stage, pane strip, router bar
│   │   └── screens.css        what the screens draw: panel lists, approval cards,
│   │                          scope card, edges, pane map, board, router popup, settings
│   └── js/
│       ├── test-toolbar.js    settings + test toolbar (loaded in <head>)
│       ├── icons.js           inline SVG sprite, icon(), status(), logo()
│       ├── strings.js         externalized copy, plurals, formats, pseudo-localization
│       ├── components.js      behaviours: menus, dialogs, toasts, tooltips, tree,
│       │                      splitter, virtual table, palette, roving focus,
│       │                      Talos.keys (shortcuts per platform)
│       ├── mock-data.js       seeded fake workspace (24 projects, 65 sessions,
│       │                      600 events, 120 tasks) + largeEvents(n)
│       ├── showcase.js        builds and wires the showcase page
│       ├── app.js             the shell: command registry, menus per platform,
│       │                      rails, panes, undo, persistence, state simulation
│       └── screens/           one file per screen area; each registers on Talos.screens
│           ├── panels.js      Panels 1–4, Approve All, event ticker
│           ├── graph.js       tree edges, graph keys, activity list, motion, scope card, pane map, pane drag
│           ├── board.js       the Board pane and the card dialog
│           ├── router.js      router combobox, commands, history
│           └── dialogs.js     Settings, Add Project, permission help, release notes
└── tools/                     development aids, not part of the prototype
    ├── contrast-check.js      WCAG contrast audit of tokens.css, all themes
    ├── lint-tokens.js         fails on hard-coded values in base/components/app/screens CSS
    ├── qa-phase1.js           95 automated checks of showcase.html in headless Chrome
    ├── qa-phase2.js           121 automated checks of index.html (the shell)
    ├── qa-phase3.js           166 automated checks of index.html (the screens)
    ├── cdp.js                 tiny Chrome DevTools driver used by the QA script
    └── build-handoff.js       regenerates the token tables below
```

**Deviation from the requested structure, and why.** The brief lists `js/app.js` and `js/mock-data.js` only. Component behaviour is needed by both `showcase.html` and `index.html`, so it lives in `components.js` rather than in `app.js`. `icons.js`, `strings.js` and `test-toolbar.js` are separate for the same reason and to keep strings externalized. `app.js` drives `index.html` only. `css/app.css` is a fourth stylesheet, also outside the brief's list: it holds the layout of `index.html` (window, title bar, rails, stage, pane strip) so that `components.css` stays a reusable library; it obeys the same tokens-only rule and is linted. Scripts are classic (not ES modules) because modules do not load from `file://`.

**Screens are views inside `index.html`**, not separate `screens/*.html` files: a page opened from `file://` cannot fetch other local files. The brief allows either. Their code is split by screen area under `js/screens/`.

---

## 3. Design principles

1. **Colour is a signal.** Surfaces, text, borders and primary buttons are neutral. Hue is reserved for four meanings:
   - indigo (`accent`) = live output, focus, where your input goes
   - red (`danger`) = needs you: a pending approval or an error
   - amber (`warning`) = running, or caution
   - green (`success`) = completed
2. **Never colour alone.** Each status has its own silhouette and a label or count. Selection is a fill plus a 1px ring.
3. **Text scales, chrome does not.** Anything holding text is in `rem`; gaps and layout widths are `px` on a 4px grid. At 150% text the rails do not grow, the text inside them does.
4. **One Tab stop per widget.** Lists, trees, tabs, toolbars, menus and segmented controls use arrow keys inside.
5. **Every drag has a keyboard path.** Splitters resize with arrow keys; later phases apply the same rule to nodes and cards.
6. **Tokens only.** `base.css` and `components.css` contain no literal colour, size, font or duration (`tools/lint-tokens.js` enforces this). The one exception is CSS system colour keywords inside `@media (forced-colors: active)`.
7. **Native frame, Talos content.** In the builds, window chrome, standard controls, menus, dialogs and materials are the platform's own. Talos draws only what no platform provides: graph, status language, pane strip, board, event and approval rows.
8. **The terminal is not ours.** A terminal pane is a Ghostty surface. Talos owns the pane header above it and the frame around it.

**Consequence for principle 1.** Native default buttons use the system accent colour on all three platforms, so the prototype's neutral-ink primary button is a prototype choice, not a porting requirement. "Colour is a signal" still holds where it matters, in the content Talos draws. The four signal colours are app-defined and do not follow the user's system accent.

### Brand

- **Mark:** an open orbit ring with a small indigo block on it. The ring is Talos circling what it guards; the block is the terminal block cursor, which is also the "live" indicator across the app.
- **Wordmark:** `TALOS` in the mono stack, semibold, tracked `0.16em`.
- **Type:** each platform's system font (SF Pro, Segoe UI Variable, Adwaita Sans) for interface text, and its mono face for anything that is data.
- **Neutrals:** warm graphite rather than blue-grey, so the indigo and the three signals are the only cool or saturated things on screen.

These are placeholders created for the prototype (assumption 4). They are isolated in `Talos.logo()` and the `.wordmark` class.

---

## 4. Tokens

Source of truth: `css/tokens.css`. Scopes are attributes, valid on `<html>` or any subtree:

| Attribute | Values | Default |
|---|---|---|
| `data-platform` | `macos`, `windows`, `linux` | the OS the page is opened on |
| `data-theme` | `light`, `dark`, `high-contrast` | follows OS (`prefers-color-scheme`, `prefers-contrast: more`) |
| `data-density` | `comfortable`, `compact` | `comfortable` |
| `data-motion` | `full`, `reduced` | follows OS (`prefers-reduced-motion`) |
| `data-text-scale` | `100`, `125`, `150` | `100` |
| `dir` | `ltr`, `rtl` | `ltr` |

<!-- TOKENS:START (generated by fable/tools/build-handoff.js; do not edit by hand) -->

### Theme tokens

| Token | Light | Dark | High contrast | Use |
|---|---|---|---|---|
| `--color-surface-canvas` | `#efeeea` | `#121210` | `#000000` | window background, rails |
| `--color-surface-panel` | `#faf9f7` | `#191917` | `#000000` | panels, centre stage |
| `--color-surface-raised` | `#ffffff` | `#21211e` | `#000000` | cards, nodes, inputs |
| `--color-surface-sunken` | `#f4f3ef` | `#151513` | `#000000` | graph canvas, wells, table header |
| `--color-surface-hover` | `#e9e7e1` | `#2a2a26` | `#262626` | hover fill |
| `--color-surface-active` | `#dddad3` | `#35352f` | `#3d3d3d` | pressed fill |
| `--color-surface-selected` | `#e4e2db` | `#30302b` | `#333333` | selected row / item |
| `--color-surface-overlay` | `#ffffff` | `#252522` | `#000000` | menus, dialogs, palette, toasts |
| `--color-surface-inverse` | `#1b1a17` | `#edebe6` | `#ffffff` | tooltips |
| `--color-scrim` | `rgb(27 26 23 / 0.36)` | `rgb(0 0 0 / 0.56)` | `rgb(0 0 0 / 0.8)` |  |
| `--color-text-primary` | `#1b1a17` | `#edebe6` | `#ffffff` | Text |
| `--color-text-secondary` | `#4d4b45` | `#bcb9b1` | `#ebebeb` |  |
| `--color-text-tertiary` | `#615e56` | `#a4a198` | `#d1d1d1` |  |
| `--color-text-disabled` | `#a09d94` | `#65635c` | `#8f8f8f` |  |
| `--color-text-inverse` | `#faf9f7` | `#191917` | `#000000` |  |
| `--color-border-subtle` | `#e2e0d9` | `#2a2a26` | `#7a7a7a` | Borders |
| `--color-border-default` | `#cfccc4` | `#3c3c36` | `#b8b8b8` |  |
| `--color-border-strong` | `#85827a` | `#7d7a71` | `#ffffff` |  |
| `--color-focus` | `#4543d6` | `#a9a8ff` | `#6fe8ff` | Focus |
| `--focus-width` | `2px` | `2px` | `3px` |  |
| `--focus-offset` | `2px` | `2px` | `2px` |  |
| `--color-action` | `#1b1a17` | `#edebe6` | `#ffffff` | Action: neutral primary buttons |
| `--color-action-hover` | `#35332e` | `#ffffff` | `#e0e0e0` |  |
| `--color-action-active` | `#000000` | `#d3d0c9` | `#c2c2c2` |  |
| `--color-on-action` | `#ffffff` | `#121210` | `#000000` |  |
| `--color-accent` | `#4543d6` | `#8e8cff` | `#b8baff` | Accent: indigo. Live output, focus, links. |
| `--color-accent-hover` | `#3836be` | `#a3a1ff` | `#d1d2ff` |  |
| `--color-accent-active` | `#2d2ba3` | `#7b79f2` | `#a0a2ff` |  |
| `--color-on-accent` | `#ffffff` | `#0d0c2b` | `#000000` |  |
| `--color-accent-text` | `#3d3bc6` | `#a9a8ff` | `#c9cbff` |  |
| `--color-accent-subtle` | `#ecebfb` | `#25244d` | `#1c1d52` |  |
| `--color-accent-border` | `#b4b3ee` | `#4d4ba6` | `#b8baff` |  |
| `--color-danger` | `#c0352b` | `#f0766a` | `#ff8f85` | Danger: red. Needs you. |
| `--color-danger-hover` | `#a82c23` | `#f58d82` | `#ffaba3` |  |
| `--color-danger-active` | `#8f241c` | `#e0635a` | `#ff776b` |  |
| `--color-on-danger` | `#ffffff` | `#1c0806` | `#000000` |  |
| `--color-danger-text` | `#a3271e` | `#ff9a8f` | `#ffa39b` |  |
| `--color-danger-subtle` | `#fbe9e6` | `#3a1c19` | `#4a1410` |  |
| `--color-danger-border` | `#e8aca5` | `#7d362f` | `#ff8f85` |  |
| `--color-warning` | `#a06c00` | `#e0ae35` | `#ffd95c` | Warning: amber. Running, caution. |
| `--color-on-warning` | `#ffffff` | `#1f1600` | `#000000` |  |
| `--color-warning-text` | `#7a5200` | `#eec25a` | `#ffe07a` |  |
| `--color-warning-subtle` | `#f8edd0` | `#332a12` | `#3d3000` |  |
| `--color-warning-border` | `#dec076` | `#6e5a1f` | `#ffd95c` |  |
| `--color-success` | `#26804e` | `#4cbb7b` | `#7cf0a8` | Success: green. Completed. |
| `--color-on-success` | `#ffffff` | `#06200f` | `#000000` |  |
| `--color-success-text` | `#1d6b40` | `#7fd6a0` | `#8ff5b5` |  |
| `--color-success-subtle` | `#e2f2e8` | `#17301f` | `#0b3a1e` |  |
| `--color-success-border` | `#a3d2b5` | `#2f6b45` | `#7cf0a8` |  |
| `--shadow-1` | `0 1px 2px rgb(27 26 23 / 0.06), 0 2px 6px rgb(27 26 23 / 0.06)` | `0 1px 2px rgb(0 0 0 / 0.4), 0 2px 6px rgb(0 0 0 / 0.3)` | `none` | Elevation |
| `--shadow-2` | `0 2px 4px rgb(27 26 23 / 0.06), 0 8px 24px rgb(27 26 23 / 0.12)` | `0 2px 4px rgb(0 0 0 / 0.4), 0 8px 24px rgb(0 0 0 / 0.45)` | `none` |  |
| `--shadow-3` | `0 4px 8px rgb(27 26 23 / 0.08), 0 24px 56px rgb(27 26 23 / 0.2)` | `0 4px 8px rgb(0 0 0 / 0.45), 0 24px 56px rgb(0 0 0 / 0.6)` | `none` |  |
| `--overlay-border-width` | `1px` | `1px` | `2px` |  |
| `--overlay-border-color` | `#cfccc4` | `#3c3c36` | `#ffffff` |  |
| `--graph-dot` | `#d6d3cb` | `#2e2e29` | `#5c5c5c` | Graph canvas |
| `--graph-edge` | `#85827a` | `#7d7a71` | `#ffffff` |  |
| `--term-bg` | `#141412` | `#0e0e0c` | `#000000` | Terminal surfaces: dark charcoal in light and dark themes |
| `--term-bg-raised` | `#1e1e1b` | `#191917` | `#000000` |  |
| `--term-fg` | `#dad7cf` | `#dad7cf` | `#ffffff` |  |
| `--term-dim` | `#9a968c` | `#9a968c` | `#d1d1d1` |  |
| `--term-border` | `#34342f` | `#2e2e29` | `#b8b8b8` |  |
| `--term-selection` | `#3a3964` | `#3a3964` | `#1c1d52` |  |
| `--term-cursor` | `#8e8cff` | `#8e8cff` | `#b8baff` |  |
| `--term-red` | `#f28b82` | `#f28b82` | `#ffa39b` |  |
| `--term-green` | `#86d9a0` | `#86d9a0` | `#8ff5b5` |  |
| `--term-yellow` | `#e8c468` | `#e8c468` | `#ffe07a` |  |
| `--term-blue` | `#8fb4ff` | `#8fb4ff` | `#a9c6ff` |  |
| `--term-magenta` | `#d3a6f5` | `#d3a6f5` | `#e4c2ff` |  |
| `--term-cyan` | `#7fd6e0` | `#7fd6e0` | `#9bebf5` |  |
| `--term-diff-add-bg` | `#1b3324` | `#1b3324` | `#0b3a1e` |  |
| `--term-diff-del-bg` | `#3b1f1c` | `#3b1f1c` | `#4a1410` |  |
| `--term-focus` | `#a9a8ff` | `#a9a8ff` | `#6fe8ff` |  |
| `--chrome-close` | `#ec6a5e` | `#ec6a5e` | `#ff8f85` | Window chrome simulation (traffic lights). Decorative only. |
| `--chrome-minimize` | `#f4bf4f` | `#f4bf4f` | `#ffd95c` |  |
| `--chrome-zoom` | `#61c554` | `#61c554` | `#7cf0a8` |  |
| `--chrome-inactive` | `#cfccc4` | `#3c3c36` | `#7a7a7a` |  |
| `--chrome-desktop` | `#d9d6ce` | `#060605` | `#1a1a1a` | area behind the simulated window |

### Signal aliases

| Token | Value | Note |
|---|---|---|
| `--signal-attention` | `var(--color-danger)` |  |
| `--signal-attention-text` | `var(--color-danger-text)` |  |
| `--signal-attention-subtle` | `var(--color-danger-subtle)` |  |
| `--signal-attention-border` | `var(--color-danger-border)` |  |
| `--signal-running` | `var(--color-warning)` |  |
| `--signal-running-text` | `var(--color-warning-text)` |  |
| `--signal-running-subtle` | `var(--color-warning-subtle)` |  |
| `--signal-running-border` | `var(--color-warning-border)` |  |
| `--signal-done` | `var(--color-success)` |  |
| `--signal-done-text` | `var(--color-success-text)` |  |
| `--signal-done-subtle` | `var(--color-success-subtle)` |  |
| `--signal-done-border` | `var(--color-success-border)` |  |
| `--signal-live` | `var(--color-accent)` |  |
| `--signal-idle` | `var(--color-text-tertiary)` |  |
| `--graph-edge-live` | `var(--color-accent)` |  |

### Typography

| Token | Value | Note |
|---|---|---|
| `--font-sans` | `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", "Segoe UI", system-ui, sans-serif` |  |
| `--font-mono` | `ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace` |  |
| `--text-xs` | `0.6875rem` | 11 |
| `--leading-xs` | `1rem` | 16 |
| `--text-sm` | `0.75rem` | 12 |
| `--leading-sm` | `1rem` | 16 |
| `--text-md` | `0.8125rem` | 13  body default (macOS) |
| `--leading-md` | `1.25rem` | 20 |
| `--text-lg` | `0.9375rem` | 15 |
| `--leading-lg` | `1.375rem` | 22 |
| `--text-xl` | `1.0625rem` | 17 |
| `--leading-xl` | `1.5rem` | 24 |
| `--text-2xl` | `1.375rem` | 22 |
| `--leading-2xl` | `1.75rem` | 28 |
| `--text-3xl` | `1.75rem` | 28 |
| `--leading-3xl` | `2.25rem` | 36 |
| `--text-term` | `0.75rem` | 12 |
| `--leading-term` | `1.125rem` | 18 |
| `--weight-regular` | `400` |  |
| `--weight-medium` | `500` |  |
| `--weight-semibold` | `600` |  |
| `--weight-bold` | `700` |  |
| `--tracking-normal` | `0` |  |
| `--tracking-caps` | `0.06em` |  |
| `--tracking-wordmark` | `0.16em` |  |
| `--measure` | `68ch` | max line length for prose |

### Spacing, radii, borders

| Token | Value | Note |
|---|---|---|
| `--space-0` | `0px` |  |
| `--space-px` | `1px` |  |
| `--space-0-5` | `2px` |  |
| `--space-1` | `4px` |  |
| `--space-1-5` | `6px` |  |
| `--space-2` | `8px` |  |
| `--space-3` | `12px` |  |
| `--space-4` | `16px` |  |
| `--space-5` | `20px` |  |
| `--space-6` | `24px` |  |
| `--space-8` | `32px` |  |
| `--space-10` | `40px` |  |
| `--space-12` | `48px` |  |
| `--space-16` | `64px` |  |
| `--radius-xs` | `2px` |  |
| `--radius-sm` | `4px` |  |
| `--radius-md` | `6px` |  |
| `--radius-lg` | `8px` |  |
| `--radius-xl` | `12px` |  |
| `--radius-full` | `999px` |  |
| `--border-1` | `1px` |  |
| `--border-2` | `2px` |  |
| `--border-3` | `3px` |  |

### Motion (full)

| Token | Value | Note |
|---|---|---|
| `--duration-instant` | `0ms` |  |
| `--duration-fast` | `80ms` |  |
| `--duration-base` | `140ms` |  |
| `--duration-slow` | `220ms` |  |
| `--duration-slower` | `320ms` |  |
| `--duration-spin` | `800ms` |  |
| `--duration-blink` | `1100ms` |  |
| `--duration-shimmer` | `1400ms` |  |
| `--duration-indeterminate` | `1600ms` |  |
| `--duration-flow` | `900ms` | one dash travelling along a live edge |
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` |  |
| `--ease-out` | `cubic-bezier(0, 0, 0.2, 1)` |  |
| `--ease-in` | `cubic-bezier(0.4, 0, 1, 1)` |  |
| `--ease-linear` | `linear` |  |
| `--motion-distance-sm` | `4px` |  |
| `--motion-distance-md` | `8px` |  |
| `--motion-scale-in` | `0.98` |  |

### Motion (reduced overrides)

| Token | Value | Note |
|---|---|---|
| `--duration-fast` | `0ms` |  |
| `--duration-base` | `0ms` |  |
| `--duration-slow` | `0ms` |  |
| `--duration-slower` | `0ms` |  |
| `--motion-distance-sm` | `0px` |  |
| `--motion-distance-md` | `0px` |  |
| `--motion-scale-in` | `1` |  |

### Density: comfortable

| Token | Value | Note |
|---|---|---|
| `--control-h-sm` | `1.5rem` | 24 |
| `--control-h-md` | `1.75rem` | 28 |
| `--control-h-lg` | `2.25rem` | 36 |
| `--control-pad-x` | `var(--space-3)` |  |
| `--control-pad-x-sm` | `var(--space-2)` |  |
| `--control-gap` | `var(--space-2)` |  |
| `--row-h` | `2rem` | 32  list and tree rows |
| `--row-h-table` | `1.75rem` | 28  table rows |
| `--row-pad-x` | `var(--space-3)` |  |
| `--panel-header-h` | `2.25rem` | 36 |
| `--panel-pad` | `var(--space-3)` |  |
| `--section-gap` | `var(--space-4)` |  |
| `--stack-gap` | `var(--space-3)` |  |

### Density: compact

| Token | Value | Note |
|---|---|---|
| `--control-h-sm` | `1.5rem` | 24 |
| `--control-h-md` | `1.5rem` | 24 |
| `--control-h-lg` | `2rem` | 32 |
| `--control-pad-x` | `var(--space-2)` |  |
| `--control-pad-x-sm` | `var(--space-1-5)` |  |
| `--control-gap` | `var(--space-1-5)` |  |
| `--row-h` | `1.5rem` | 24 |
| `--row-h-table` | `1.5rem` | 24 |
| `--row-pad-x` | `var(--space-2)` |  |
| `--panel-header-h` | `1.75rem` | 28 |
| `--panel-pad` | `var(--space-2)` |  |
| `--section-gap` | `var(--space-3)` |  |
| `--stack-gap` | `var(--space-2)` |  |

### Icons

| Token | Value | Note |
|---|---|---|
| `--icon-xs` | `0.75rem` | 12 |
| `--icon-sm` | `0.875rem` | 14 |
| `--icon-md` | `1rem` | 16 |
| `--icon-lg` | `1.25rem` | 20 |
| `--icon-xl` | `2rem` | 32 |
| `--icon-stroke` | `1.5` |  |
| `--logo-stroke` | `2` | on the 24x24 logo grid |

### Layers (z-index)

| Token | Value | Note |
|---|---|---|
| `--z-base` | `0` |  |
| `--z-raised` | `1` |  |
| `--z-sticky` | `10` |  |
| `--z-splitter` | `20` |  |
| `--z-banner` | `30` |  |
| `--z-popover` | `1000` |  |
| `--z-dialog` | `1200` |  |
| `--z-palette` | `1300` |  |
| `--z-toast` | `1400` |  |
| `--z-tooltip` | `1500` |  |
| `--z-test-toolbar` | `1600` |  |

### Component and shell sizes

| Token | Value | Note |
|---|---|---|
| `--titlebar-h` | `2.5rem` | 40 |
| `--menubar-h` | `1.75rem` | 28 |
| `--statusbar-h` | `1.5rem` | 24 |
| `--banner-min-h` | `2rem` | 32 |
| `--rail-left-w` | `264px` |  |
| `--rail-right-w` | `304px` |  |
| `--rail-min-w` | `208px` |  |
| `--rail-max-w` | `420px` |  |
| `--rail-collapsed-w` | `2.5rem` | 40 |
| `--graph-slim-w` | `264px` |  |
| `--graph-slim-min-w` | `200px` |  |
| `--graph-slim-max-w` | `480px` |  |
| `--pane-term-w` | `392px` |  |
| `--pane-board-w` | `680px` |  |
| `--pane-min-w` | `280px` |  |
| `--pane-max-w` | `1200px` |  |
| `--splitter-hit` | `8px` | pointer target of a splitter |
| `--splitter-line` | `1px` |  |
| `--splitter-line-active` | `2px` |  |
| `--window-min-w` | `1120px` |  |
| `--window-min-h` | `700px` |  |
| `--window-default-w` | `1440px` |  |
| `--window-default-h` | `900px` |  |
| `--menu-min-w` | `13rem` | Overlays |
| `--menu-max-w` | `22rem` |  |
| `--tooltip-max-w` | `17rem` |  |
| `--toast-w` | `23rem` |  |
| `--dialog-w-sm` | `25rem` |  |
| `--dialog-w-md` | `32rem` |  |
| `--dialog-w-lg` | `46rem` |  |
| `--dialog-max-h` | `86vh` |  |
| `--palette-w` | `40rem` |  |
| `--palette-list-max-h` | `22rem` |  |
| `--palette-offset-top` | `14vh` |  |
| `--field-max-w` | `22rem` | Forms |
| `--checkbox-size` | `1rem` |  |
| `--switch-w` | `2rem` |  |
| `--switch-h` | `1.125rem` |  |
| `--switch-thumb` | `0.875rem` |  |
| `--tree-indent` | `1rem` | Data |
| `--table-min-col` | `4.5rem` |  |
| `--progress-h` | `0.25rem` |  |
| `--progress-h-lg` | `0.5rem` |  |
| `--spinner-sm` | `0.75rem` |  |
| `--spinner-md` | `1rem` |  |
| `--spinner-lg` | `1.5rem` |  |
| `--skeleton-line-h` | `0.625rem` |  |
| `--status-size` | `0.75rem` | 12 |
| `--live-block-w` | `0.4375rem` | 7 |
| `--live-block-h` | `0.75rem` | 12 |
| `--node-min-w` | `9.5rem` | Graph |
| `--node-max-w` | `15rem` |  |
| `--node-orchestrator-min-w` | `14rem` |  |
| `--graph-grid` | `24px` |  |
| `--graph-dot-size` | `1px` |  |
| `--graph-edge-w` | `1.5px` |  |
| `--node-w` | `11rem` | 176  agent and terminal nodes |
| `--node-project-focus-w` | `15rem` | 240  the project in focus |
| `--node-project-passive-w` | `11rem` | 176  a project working in the background |
| `--node-project-inactive-w` | `7.5rem` | 120  a project with nothing running |
| `--node-action-size` | `var(--control-h-sm)` | 24  Show Activity button on a node |
| `--tree-gap-x` | `var(--space-4)` | 16  between sibling branches |
| `--tree-gap-y` | `var(--space-10)` | 40  between levels: room for the edges |
| `--tree-indent` | `var(--space-5)` | 20  per level in the narrow column |
| `--tree-rail-inset` | `var(--space-2)` | 8   where the rail leaves its parent in the narrow column |
| `--graph-edge-dash` | `6px` | dash and gap of a live edge |
| `--opacity-disabled` | `0.5` | Opacity |
| `--opacity-muted` | `0.72` |  |

### Platform: macOS (default)

| Token | Value | Note |
|---|---|---|
| `--font-sans` | `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", system-ui, sans-serif` |  |
| `--font-mono` | `ui-monospace, "SF Mono", SFMono-Regular, Menlo, monospace` |  |

### Platform: Windows overrides

| Token | Value | Note |
|---|---|---|
| `--font-sans` | `"Segoe UI Variable Text", "Segoe UI Variable", "Segoe UI", system-ui, sans-serif` |  |
| `--font-mono` | `"Cascadia Mono", "Cascadia Code", Consolas, ui-monospace, monospace` |  |
| `--text-xs` | `0.75rem` | 12  Windows minimum |
| `--leading-xs` | `1rem` | 16 |
| `--text-sm` | `0.75rem` | 12  caption |
| `--leading-sm` | `1rem` | 16 |
| `--text-md` | `0.875rem` | 14  body |
| `--leading-md` | `1.25rem` | 20 |
| `--text-lg` | `1.125rem` | 18  body large |
| `--leading-lg` | `1.5rem` | 24 |
| `--text-xl` | `1.25rem` | 20  subtitle |
| `--leading-xl` | `1.75rem` | 28 |
| `--text-2xl` | `1.75rem` | 28  title |
| `--leading-2xl` | `2.25rem` | 36 |
| `--text-3xl` | `2.5rem` | 40  title large |
| `--leading-3xl` | `3.25rem` | 52 |
| `--radius-md` | `4px` | controls |
| `--titlebar-h` | `3rem` | 48  Windows title bar that holds a search box |
| `--radius-xl` | `8px` | overlays and dialogs |

### Platform: Linux overrides

| Token | Value | Note |
|---|---|---|
| `--font-sans` | `"Adwaita Sans", Inter, Cantarell, "Noto Sans", system-ui, sans-serif` |  |
| `--font-mono` | `"Adwaita Mono", "Source Code Pro", "DejaVu Sans Mono", "Liberation Mono", ui-monospace, monospace` |  |
| `--text-xs` | `0.75rem` | 12 |
| `--leading-xs` | `1rem` | 16 |
| `--text-sm` | `0.8125rem` | 13 |
| `--leading-sm` | `1.125rem` | 18 |
| `--text-md` | `0.9375rem` | 15  body, GNOME default 11pt |
| `--leading-md` | `1.375rem` | 22 |
| `--text-lg` | `1.0625rem` | 17 |
| `--leading-lg` | `1.5rem` | 24 |
| `--text-xl` | `1.25rem` | 20 |
| `--leading-xl` | `1.75rem` | 28 |
| `--text-2xl` | `1.5rem` | 24 |
| `--leading-2xl` | `2rem` | 32 |
| `--text-3xl` | `1.875rem` | 30 |
| `--leading-3xl` | `2.5rem` | 40 |
| `--titlebar-h` | `2.875rem` | 46  header bar; prototype choice |

### App shell (phase 2)

| Token | Value | Note |
|---|---|---|
| `--deskbar-h` | `1.75rem` | 28  strip above the window: system menu bar on macOS, prototype controls everywhere |
| `--desktop-pad` | `24px` |  |
| `--window-control-size` | `0.75rem` | 12  macOS-style window control dot |
| `--caption-btn-w` | `2.875rem` | 46  Windows caption button |
| `--titlebar-search-w` | `22rem` |  |
| `--titlebar-search-min-w` | `2.25rem` |  |
| `--stage-min-w` | `480px` | centre stage never gets narrower than this |
| `--rail-auto-right-below` | `1360px` | window narrower than this: right rail collapses to its bar |
| `--rail-auto-both-below` | `1200px` | window narrower than this: both rails collapse |
| `--rail-panel-min-h` | `96px` |  |
| `--rail-panel-default-h` | `46%` |  |
| `--graph-min-w` | `44rem` | the graph scrolls instead of squeezing its nodes |
| `--graph-min-h` | `20rem` |  |
| `--dock-pad` | `12px` |  |
| `--router-max-w` | `52rem` |  |
| `--pane-title-min-w` | `3rem` |  |
| `--dock-more-w` | `10rem` | room kept for the "N more projects" button |
| `--filter-stale` | `grayscale(1)` | last-known terminal output: colour removed, contrast kept |

### Screens (phase 3)

| Token | Value | Note |
|---|---|---|
| `--event-row-h` | `2.75rem` | 44  fixed, so the list can be virtualized |
| `--event-time-w` | `5rem` | fits 08:37:37 AM in the mono face |
| `--approval-cmd-max-h` | `6rem` | a long command scrolls inside its card |
| `--approve-list-max-h` | `16rem` |  |
| `--tele-name-w` | `38%` |  |
| `--tele-tokens-w` | `22%` |  |
| `--tele-pct-w` | `2.5rem` |  |
| `--scope-count-min-w` | `4.75rem` | Graph extras |
| `--activity-glyph-w` | `1rem` | 16  result glyph column in the activity list |
| `--panemap-chip-max-w` | `11rem` |  |
| `--drag-edge` | `48px` | distance from a strip edge at which dragging scrolls it |
| `--opacity-dragging` | `0.5` |  |
| `--board-narrow-w` | `35rem` | 560  below this pane width the columns stack |
| `--kcol-min-w` | `8.5rem` | 136  four columns fit the 592px a board gets in the default window |
| `--pane-board-min-w` | `560px` | a board never opens narrower than this, even if the strip is |
| `--kcol-hint-h` | `3.5rem` |  |
| `--kcard-skeleton-h` | `5.5rem` |  |
| `--kcard-title-lines` | `2` |  |
| `--kcard-desc-lines` | `3` |  |
| `--drop-line` | `3px` |  |
| `--router-popup-max-h` | `17rem` | Router |
| `--router-optname-w` | `11rem` |  |
| `--settings-panel-h` | `24rem` | Settings and small dialogs |
| `--settings-panel-max-h` | `50vh` |  |
| `--setting-label-w` | `8.5rem` |  |

### Text scale

| Scope | `--text-scale` |
|---|---|
| `[data-text-scale="100"]` (default) | `1` |
| `[data-text-scale="125"]` | `1.25` |
| `[data-text-scale="150"]` | `1.5` |

<!-- TOKENS:END -->

### Contrast

`node fable/tools/contrast-check.js` checks 146 foreground/background pairs per theme: text on every surface it can sit on (4.5:1), text on tints and solids (4.5:1), control borders, focus rings, status glyphs and graph edges (3:1), and terminal colours on terminal surfaces (4.5:1). All 438 checks pass. The showcase "Colour" section recomputes 25 of them live in the current theme.

---

## 5. Components

Class names are in `css/components.css`. State hooks: real pseudo-classes and ARIA attributes, plus forced classes (`.is-hover`, `.is-focus`, `.is-active`, `.is-selected`, `.is-loading`, `.is-disabled`, `.is-error`, `.is-dragging`, `.is-collapsed`) so the showcase can render states statically.

### 5.1 State coverage

"—" means the state does not apply to that component.

| Component | Default | Hover | Focus | Active | Disabled | Loading | Error | Empty | Selected |
|---|---|---|---|---|---|---|---|---|---|
| Button | yes | yes | yes | yes | yes (`disabled`, `aria-disabled`) | yes (`aria-busy`) | — | — | yes (`aria-pressed`, toggles only) |
| Input, textarea | yes | yes | yes | — | yes, plus read-only | yes (spinner in wrapper) | yes (`aria-invalid` + message) | yes (placeholder) | — |
| Select | yes | yes | yes | native | yes | — | yes | yes (placeholder option) | native |
| Checkbox, radio, switch | yes | yes | yes | — | yes | — | yes (checkbox) | — | checked, indeterminate |
| Segmented control | yes | yes | yes | — | yes (per option) | — | — | — | yes (`aria-checked`) |
| Tabs | yes | yes | yes | — | yes | — | — | — | yes (`aria-selected`) |
| Toolbar | yes | via children | via children | via children | via children | — | — | — | via children |
| Status bar | yes | yes | yes | — | — | — | danger / warning items | — | — |
| List | yes | yes | yes | yes | yes | skeleton rows | error state block | empty state block | yes |
| Tree | yes | yes | yes | — | yes | skeleton rows | error state block | empty state block | yes, plus expanded / collapsed |
| Data table | yes | yes (row) | yes (region + row) | — | — | yes (skeleton rows) | yes (message + Retry) | yes | yes (row), sorted asc / desc |
| Panel | yes | yes (header) | yes | — | — | via body | via body | via body | expanded / collapsed |
| Dialog | yes | — | trapped | — | — | via button | inline field errors | — | default, danger |
| Toast | yes | pauses timer | pauses timer | — | — | yes | yes (stays until dismissed) | — | info, success, warning, danger |
| Tooltip | yes | stays open | opens on focus | — | — | — | — | — | — |
| Menu, context menu, menubar | yes | yes | yes | yes | yes | — | — | — | checked, submenu open |
| Command palette | yes | yes | in input | — | — | yes | — | yes ("No matches") | yes (`aria-selected`) |
| Split panes / splitter | yes | yes | yes | dragging | yes (`aria-disabled`) | — | — | — | — |
| Progress | determinate | — | — | — | — | indeterminate | danger variant | 0% | success, warning variants |
| Spinner | yes | — | — | — | — | is the loading state | — | — | sm, md, lg |
| Skeleton | yes | — | — | — | — | is the loading state | — | — | text, block, circle |
| Badge, kbd | yes | — | — | — | — | — | danger | — | accent, warning, success, solid, count, mono |
| Status glyph | 8 kinds | — | — | — | — | starting | error | idle | — |
| Live block | blinking | — | — | — | — | — | — | — | paused |
| Signal triad | yes | yes (large) | yes (large) | — | — | — | — | zero counts dim | sm, lg |
| Banner | neutral | — | via actions | — | — | spinner variant | danger | — | info, warning, success |
| Empty state | neutral | — | via actions | — | — | — | danger | is the empty state | warning (permission) |
| Graph node | yes | yes | yes | — | inactive | starting | error | — | selected, pane-focused, lead; project: focus, passive, inactive |
| Terminal placeholder | yes | — | yes (frame) | — | — | — | — | — | text selection |

### 5.2 Keyboard and semantics

| Component | Element / role | Keyboard | Notes |
|---|---|---|---|
| Button | `<button>` | Enter, Space | Icon-only buttons need `aria-label` and a tooltip. Use `aria-disabled` when the reason must stay discoverable. |
| Input | `<label>` + `<input>` | native | Error text is linked with `aria-describedby`; border, icon and message together signal the error. |
| Select | native `<select>` | native | Kept native on purpose. |
| Switch | `<input type="checkbox" role="switch">` | Space | |
| Segmented | `role="radiogroup"` of `role="radio"` | ← → (↑ ↓), Home, End; value follows focus | Inside a toolbar it stops wrapping so arrows can leave it. |
| Tabs | `role="tablist"`, `tab`, `tabpanel` | ← →, Home, End; automatic activation | Settings only. |
| Toolbar | `role="toolbar"` | ← →, Home, End | One Tab stop. |
| List | `role="listbox"`, `option` | ↑ ↓, Home, End, Enter / Space select | Selection does not follow focus, so arrowing never switches project by accident. |
| Tree | `role="tree"`, `treeitem`, `group` | ↑ ↓, → expand / enter, ← collapse / parent, Home, End, Enter, Space, type-ahead | `aria-level` and indent are set by script. |
| Data table | native `<table>` in a focusable `role="region"` | ↑ ↓, Page Up / Down, Home, End, Enter | `aria-rowcount` / `aria-rowindex` carry the real size. Sort buttons set `aria-sort`. |
| Panel | `<section>` + header `<button aria-expanded>` | Enter, Space | Emits `talos:panel-toggle`. |
| Dialog | `<dialog>` + `showModal()` | Tab trapped, Esc closes | Focus returns to the opener. Destructive dialogs focus Cancel. Footer order follows the platform: Cancel then default action on macOS and Linux, default action then Cancel on Windows (DOM order changes, so Tab order matches). |
| Toast | region + live announcement | Tab reaches actions | Never the only place an outcome is shown. Undo is also on the Undo shortcut. |
| Tooltip | `role="tooltip"` | shows on focus, Esc hides | 500ms hover delay; hoverable and persistent. |
| Menu | `role="menu"`, `menuitem`, `menuitemcheckbox`, `menuitemradio` | ↑ ↓, Home, End, Enter / Space, → submenu, ← back, Esc, type-ahead | Opens on right-click, Ctrl-click, Menu key, Shift+F10, Ctrl+Return. |
| Menubar | `role="menubar"` | ← →, ↓ opens, Home, End | Prototype stand-in for the platform menu model (section 9.4). |
| Palette | `<dialog>` + `role="combobox"` + `listbox` | type to filter, ↑ ↓, Enter, Esc | `aria-activedescendant`; result count announced. Port as a custom panel window. |
| Splitter | `role="separator"`, focusable | ← → or ↑ ↓ (16px), Shift (64px), Home / End (min / max), Enter or double-click (reset) | `aria-valuenow/min/max/text`. Pointer-captured, rAF-throttled, mirrored in RTL, persisted. |

### 5.3 Status language

| Status | Glyph | Colour token | Meaning |
|---|---|---|---|
| waiting | diamond | `--signal-attention` | Needs your approval |
| running | triangle | `--signal-running` | Working |
| done | check | `--signal-done` | Completed |
| idle | ring | `--signal-idle` | Ready, nothing to do |
| error | cross | `--signal-attention` | Failed, crashed or lost its network |
| exited | square | `--signal-idle` | Process ended, can be restarted |
| starting | dashed ring | `--signal-idle` | Launching |
| terminal | prompt | `--color-text-secondary` | Shell in a terminal pane |

- **Live block** (`.live`): the indigo block cursor, shown while `session.streaming` is true. Static under reduced motion.
- **Signal triad** (`.signals`): approvals, running, completed, always in that order. The accessible name is the full sentence, for example "1 approval pending, 2 agents running, 9 tasks completed".
- Mapping from the data model: `session.status` `running` → running, `waiting` → waiting, `idle` → idle, `error` → error, `ghostty` → terminal. `exited` and `starting` are UI states the package asks for (PTY exited, harness starting) that the data model does not yet name; see open question 3.

### 5.4 Behaviours worth copying exactly

- **Overlays live inside the top-most modal.** While a `<dialog>` is modal the rest of the page is inert, so menus, tooltips, toasts and the live region are appended to the open dialog (`ui.topHost()`).
- **Menus ignore the scroll caused by focusing their trigger** (200ms guard) but close on any later outside scroll, resize or window blur.
- **Toast timing:** 5s; 8s with an action; errors and loading toasts persist. Timers pause on hover and focus. Four visible at most.
- **Virtual table:** row height is read from `--row-h-table`, so density and text scale changes re-measure. Overscan is 8 rows. 100,000 rows keep about 20–30 rows in the DOM.
- **Panel body** uses `flex: 1 1 auto` with `min-block-size: 0`: it sizes to content when the panel is free-standing and scrolls when the panel has a fixed height.

---

## 6. Internationalization

- All product copy goes through `Talos.t(key, params)` in `js/strings.js`. Plurals use `Intl.PluralRules`; numbers, times and relative times use `Intl`.
- Static HTML declares `data-i18n="key"` and `data-i18n-attr="aria-label:key"`.
- **Pseudo-localization** accents every string and pads it by about 35%. Text that is data rather than copy opts out with `data-no-l10n` (project names, PTY devices, terminal output).
- **RTL:** logical properties throughout. Directional icons carry `.icon--flip`. Data strings (`.mono`, badges, meta columns, `code`, `kbd`) and the terminal surface are isolated as LTR so `118×42` and paths never reorder.
- The showcase page's own explanatory text is documentation and is written inline; it is still pseudo-localized by a DOM walker so expansion can be tested.

## 7. Accessibility summary (phase 1)

- WCAG 2.2 AA is the target. Contrast: see section 4.
- Focus: one 2px ring (`--color-focus`, 3px in high contrast), offset 2px, inset inside clipped containers. The automated check confirms every focusable element on the showcase shows an indicator.
- Target size: 24px minimum in both densities (2.5.8).
- Reduced motion: transition tokens become 0ms; spinners, the live block, skeleton shimmer and the indeterminate bar stop. The indeterminate bar becomes a static hatch so it still reads as "busy".
- Text scale: tested at 100, 125 and 150%, alone and combined with pseudo-localization, at the 1120px minimum width, on all three platform settings, with no horizontal page overflow.
- **Forced colours (Windows contrast themes)** are a target now that Windows is. Selection becomes a `Highlight` frame, focus is drawn in `CanvasText`, and fills that carry meaning (progress, live block, checked boxes, switches, splitter, spinner) are repainted with system colours. The rules were checked under Chrome's emulated `forced-colors` media query; they have not been checked on a real Windows contrast theme.
- High contrast per platform: macOS Increase Contrast, Windows contrast themes, GNOME High Contrast. The prototype's `high-contrast` theme stands for the first and third.
- Text scaling per platform: Windows and GNOME have a system text-size setting that native controls follow; Talos-drawn content must follow it too. The prototype's 100/125/150% switch simulates that.

## 8. Mock data

`js/mock-data.js` follows the context package's shapes exactly: `Project`, `Session`, `ApprovalRequest`, `KanbanTask`, `EventBusItem`. Data is generated from a fixed seed, so every load shows the same workspace. Project names, commands and events are invented sample data.

## 9. Native mapping

### 9.1 What ports and what does not

| Layer | Port it? | Notes |
|---|---|---|
| Layout: four anchored panels, rails, centre stage, pane strip, sizes and collapse rules | Yes, as specified | Sizes in the "Component and shell sizes" table are the spec. |
| Behaviour: keyboard model, focus order, state coverage, undo, retry, toast timing | Yes | Section 5. |
| Copy and string keys | Yes | `js/strings.js`. |
| Status language: glyph shapes, signal triad, live block | Yes, custom-drawn on every platform | Section 5.3. |
| Signal colours (attention, running, done, live) | Yes, as app-defined colours | Re-tune per platform so they sit well on its materials; keep the contrast ratios. |
| Neutral surfaces, text and border colours | No | Use system colours and materials (9.2). |
| Control skin: button, input, menu, dialog and tooltip visuals, radii, shadows, control heights | No | Use native controls (9.3). |
| Fonts and type ramp | No | Use the system text styles. |
| `--term-*` tokens and the `.term` component | No | Ghostty renders the terminal with its own configuration. |

**Custom-drawn on every platform** (no native equivalent): graph canvas, nodes and edges; status glyphs; signal triad; live block; pane strip and pane headers; board cards; event rows; approval cards; router prompt; command palette; skeletons.

### 9.2 Surfaces and materials

| Prototype role | macOS | Windows | Linux |
|---|---|---|---|
| Rails (Panels 1–4), title bar, pane headers: `--color-surface-canvas` | The Liquid Glass layer. Sidebars and toolbars get it from the system. | Mica window backdrop | `--sidebar-bg-color`, `--headerbar-bg-color` |
| Centre stage and panel bodies: `--color-surface-panel` | Content layer: standard window background, no glass | Content layer on top of Mica | `--window-bg-color`, `--view-bg-color` |
| Nodes, cards, inputs: `--color-surface-raised` | Opaque, custom-drawn, in the content layer | Card fill | `--card-bg-color` |
| Menus, popovers, tooltips, palette: `--color-surface-overlay` | System menus and popovers | Flyouts (Acrylic) | `--popover-bg-color` |
| Dialogs | Sheet or alert | `ContentDialog` | `AdwDialog`, `AdwAlertDialog` (`--dialog-bg-color`) |
| Danger, warning, success | App-defined signal colours | App-defined signal colours | App-defined; Adwaita's `--error-color`, `--warning-color`, `--success-color` for standard widgets |

Rules taken from Apple's guidance, because they constrain the layout:

- Liquid Glass is a functional layer for controls and navigation that floats above content. It is not for the content layer, and custom glass effects should be used sparingly ([Apple HIG, Materials](https://developer.apple.com/design/human-interface-guidelines/materials)).
- Content can extend beneath sidebars ([Apple HIG, Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars)). For Talos this suggests the graph canvas runs under both rails on macOS. Proposed, not yet designed.
- Toolbars should avoid custom backgrounds and tinted controls ([Apple HIG, Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)). Pane headers therefore stay monochrome except for the status glyph.

Windows values used by the prototype's Windows setting: 4px radius for controls and 8px for overlays ([Microsoft, Geometry in Windows 11](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/geometry)); type ramp 12/16, 14/20, 18/24, 20/28, 28/36 with a 12px minimum ([Microsoft, Typography in Windows](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/typography)). Adwaita colour variables are listed in the [libadwaita CSS variables reference](https://gnome.pages.gitlab.gnome.org/libadwaita/doc/main/css-variables.html). The Mica, Acrylic and Adwaita sidebar, card, popover and dialog names in the table are from general platform knowledge and were not re-checked.

### 9.3 Controls

Entries marked ✓ were checked against vendor documentation on 2026-12-29. The others are from general platform knowledge and should be confirmed by each platform's engineer before they are relied on.

| Prototype component | macOS (SwiftUI / AppKit) | Windows (WinUI 3) | Linux (GTK 4 / libadwaita) |
|---|---|---|---|
| Button | `Button`; `.buttonStyle(.glass)` / `.glassProminent` ✓ | `Button` ✓, accent style for the default action | `GtkButton` with `.suggested-action`, `.destructive-action`, `.flat` |
| Text input | `TextField` | `TextBox` ✓ | `GtkEntry`, `AdwEntryRow` |
| Select | `Picker` (menu style) | `ComboBox` ✓ | `GtkDropDown`, `AdwComboRow` |
| Checkbox, radio | `Toggle` (checkbox), `Picker` (radio group) | `CheckBox` ✓, `RadioButtons` | `GtkCheckButton` |
| Switch | `Toggle` (switch) | `ToggleSwitch` | `GtkSwitch`, `AdwSwitchRow` |
| Segmented control | `Picker` (segmented) | `SelectorBar` ✓ | `AdwToggleGroup` |
| Tabs (Settings only) | `TabView` in the Settings scene | `SelectorBar` or `NavigationView` | `AdwViewSwitcher`, `AdwPreferencesDialog` pages |
| Toolbar | `.toolbar` (glass, system-grouped) ✓ | `CommandBar` ✓ | `AdwHeaderBar` ✓ |
| List | `List(selection:)` | `ListView` ✓ | `GtkListView`, `GtkListBox` |
| Tree | `OutlineGroup`, `List(children:)` | `TreeView` | `GtkListView` + `GtkTreeListModel` |
| Data table (virtualized) | `Table` | No first-party data grid; `ListView` or `ItemsView` with a column template ✓ | `GtkColumnView` |
| Collapsible panel | `DisclosureGroup` or custom | `Expander` | `GtkExpander`, `AdwExpanderRow` |
| Dialog | `.sheet`, `.alert`, `.confirmationDialog` | `ContentDialog` ✓ | `AdwDialog`, `AdwAlertDialog` |
| Toast | Custom overlay | `InfoBar` ✓ or custom overlay | `AdwToast` in `AdwToastOverlay` |
| Tooltip | `.help()` | `ToolTipService` ✓ | Widget tooltip text |
| Menu, context menu | `Menu`, `.contextMenu` | `MenuFlyout` ✓ | `GMenu` + `GtkPopoverMenu` |
| Menu bar | System menu bar via `Commands` | `MenuBar` ✓ | None; primary menu in the header bar ✓ |
| Command palette | Custom | Custom | Custom |
| Splitter | `HSplitView` / `NSSplitView`, or a custom divider | No built-in splitter ✓; `GridSplitter` from Windows Community Toolkit Sizers ✓, or custom | `GtkPaned` |
| Status bar | Custom row | Custom row; there is no status bar control ✓ | Custom row |
| Progress | `ProgressView` | `ProgressBar`, `ProgressRing` ✓ | `GtkProgressBar`, `AdwSpinner` |
| Terminal pane body | libghostty surface in a native view | libghostty surface in a native view (see 9.5) | libghostty surface in a native view |

Sources for the checked entries: [Apple, Adopting Liquid Glass](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass); [Microsoft, Windows Forms patterns and their WinUI 3 equivalents](https://learn.microsoft.com/fi-fi/windows/apps/get-started/line-of-business/migrate-winforms-patterns); [Microsoft, Display tabular data in a WinUI app](https://learn.microsoft.com/en-us/windows/apps/get-started/line-of-business/display-tabular-data); [Microsoft, SelectorBar](https://learn.microsoft.com/en-us/windows/apps/design/controls/selector-bar); [Microsoft, Geometry in Windows 11](https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/geometry); [Microsoft Q&A on Community Toolkit Sizers](https://learn.microsoft.com/en-us/answers/questions/5746230/why-does-communitytoolkit-uwp-controls-primitive-u); [GNOME Human Interface Guidelines](https://developer.gnome.org/hig/).

Where a platform has no native control (data table and splitter on Windows, command palette everywhere), the prototype's behaviour in section 5.2 is the specification.

### 9.4 Conventions that differ

| Topic | macOS | Windows | Linux (GNOME) |
|---|---|---|---|
| Window controls | Traffic lights, leading edge | Caption buttons, trailing edge | Header bar, close button at the trailing edge |
| Menus | System menu bar | `MenuBar` in the title bar row | Primary menu in the header bar, no menu bar |
| Shortcut modifier | ⌘ | Ctrl+Shift or Alt | Ctrl+Shift or Alt |
| Dialog buttons | Cancel, then default action | Default action, then Cancel | Cancel, then default action |
| Settings | Separate Settings window | Dialog or settings page | `AdwPreferencesDialog` |
| System font | SF Pro | Segoe UI Variable | Adwaita Sans |
| Corner radii | System | 4px controls, 8px overlays | System |
| High contrast | Increase Contrast | Contrast themes (forced colours) | High Contrast |
| Background presence | Dock badge, menu bar extra | Taskbar badge, notification-area icon | Notifications only |

Shortcuts: the full three-column table is in `fable/docs/01-discovery-and-strategy.md`, section 6.2. Its source in code is `KEYMAP` in `js/components.js`. Use `"key:<id>"` for menu, palette and tooltip shortcut labels and `data-key="<id>"` in markup; never write a literal `⌘K`.

Still platform-neutral in phase 1 and switched in phase 2 with the shell: window chrome, title bar height and the menu model.

### 9.5 Terminal panes

- A terminal pane is a Talos pane header plus one Ghostty surface. The header shows what Talos knows from outside the PTY: pane number, status glyph, name, driver, PTY device, `cols×rows`, and the actions Interrupt, Clear and Detach.
- The surface receives every key except Talos shortcuts (9.4). Right-click, selection, scrollback, links and copy inside it are Ghostty's.
- Harness panes run the harness's own CLI. Its prompt, tool-call output, diffs, slash commands, permission questions and status line are the CLI's and are not specified here.
- Talos mirrors a harness that is waiting on a permission question as an approval (Panel 4, red count, node status). How Talos learns that state is open question 8.
- The terminal follows the user's Ghostty configuration for font and colours. Whether Talos should override the colour scheme to match its light or dark theme is open question 9.
- **Windows:** the Ghostty app has no Windows build, and its 1.4.0 release notes drop the Windows GUI from the roadmap and point downstream projects to libghostty, which does support Windows ([Ghostty 1.4.0 release notes](https://ghostty.org/docs/install/release-notes/1-4-0)). On Windows, Talos would embed libghostty and provide the host view itself. Open question 10.

---

## 10. Open questions (carried forward)

1. Should a high-contrast **light** theme exist as well? macOS "Increase Contrast" applies to both appearances. The token structure makes it one more block.
2. Is the placeholder mark and wordmark acceptable to carry into phases 2 and 3?
3. Should `exited` and `starting` become values of `Session.status` in the Rust model, or stay derived UI states?
4. Light-theme amber is a dark gold (`#a06c00`) because a brighter amber cannot reach 3:1 on a light surface. Acceptable, or should running use a filled amber chip with dark text instead?
5. Open questions 1–14 from `01-discovery-and-strategy.md` still stand with their defaults. Those added with the native-platform corrections are repeated here because they affect the port most:
6. Is the Linux target GNOME's Adwaita (GTK 4 + libadwaita)? Default: yes.
7. The TUI / Raw toggle is removed, since a native CLI has one view. Is a second view still wanted? Default: removed.
8. How does Talos read a harness's state (hooks, screen detection, both), and can Panel 4 answer every CLI's permission prompt? Default: the UI assumes state is known and has an "unknown" status for when it is not.
9. Should embedded Ghostty follow the user's own Ghostty theme, or be set by Talos to match the app's light or dark theme? Default: follow the user's configuration.
10. On Windows, is embedding libghostty with a Talos-provided host view the plan? Default: yes.
11. Do subagents have their own PTY that can open as a pane? Default: yes, they open as their own pane.
12. The shortcut bindings for Windows and Linux are proposals. Do you want to review them before phase 2 wires them up? Default: use them as listed.
13. **Do sessions keep running when the Talos window closes or the app quits?** Default: yes, they live in the core, so closing needs no confirmation. (Step 3, Q1.)
14. Is there a "Remove Project" action? Default: none. (Step 3, Q2.)
15. What does "rig telemetry" contain beyond tokens and context use? Default: those two, from the `Session` model. (Step 3, Q3.)
16. Where does a router `!command` run? Default: a new terminal session in the focused project's folder, opened as a pane. (Step 3, Q4.)
17. Must a project be a Git repository, and how are harness CLIs located? Default: yes; on PATH. (Step 3, Q5.)
18. Does `EventBusItem` have a type or severity? Default: no. (Step 3, Q6.)
19. Do panes of the previous project stay open when the focused project changes? Default: yes, with a project badge. (Step 3, Q7.)
20. What does the router's `/plan` command do? Default: it adds a card to Future Plans in the focused project. (Step 3, Q8.)
21. What does Talos log, and does anything leave the machine (telemetry, crash reports)? The Privacy text in Settings and "Nothing leaves your machine" on the first-run card depend on the answer. Default: a local log of app events and errors, nothing uploaded. (Step 3, Q9.)
22. Is Talos sandboxed (Mac App Store, Flatpak, MSIX)? The "How to Allow Access" steps and the folder-permission flow depend on it. Default: generic steps per platform. (Step 3, Q10.)
23. Should board card order be stored by the core (shared between machines) or per installation? Default: per installation, with the layout. (Graph node positions are no longer stored: the tree lays itself out, section 13.)

---

## 11. App shell (phase 2)

`index.html` + `css/app.css` + `js/app.js`. The full screen-by-screen specification is in `fable/docs/03-screens-and-flows.md`; this section is what a native developer needs to know about how the shell is put together.

### 11.1 What is real and what is simulated

| Part | In the prototype | In the native app |
|---|---|---|
| Window, title bar, window controls | Drawn in HTML, switched by the Platform setting | The platform's own window and title bar. Only the contents of the title bar (rail toggles, search field) are Talos's. |
| The dashed bar above the window | Prototype equipment: window size, Simulate menu, link to the component library | Does not exist. |
| macOS system menu bar | Drawn in the strip above the window | `NSMenu` / SwiftUI `Commands`. |
| Rails, panels, splitters, pane strip, router bar, status bar | Real layout and behaviour | Port as specified. WinUI 3 has no splitter or status bar control (section 9.3), so those are custom there. |
| Terminal body | A few illustrative lines; takes focus; does not accept input | An embedded Ghostty surface. |
| Core, network, permissions, crash, update | Simulated by the test toolbar's Screen state and the Simulate menu | Real signals from `talos-rig-core` and the OS. |
| Latency | `setTimeout`: pane attach 350ms, spawn 1200ms, restart 900ms, queue flush 900ms, retry 900ms per attempt | Real. Keep the optimistic behaviour. |

### 11.2 One command registry

`cmd(id, { title, key, icon, run, enabled, checked })` in `app.js` is the single list of commands. Menus (per platform), the command palette, context menus, toolbar buttons (`data-cmd`), tooltips and the Keyboard Shortcuts sheet are all generated from it. A command that is not available is disabled in menus, left out of the palette, and explains itself in the status bar if invoked by shortcut. Port this as one command table per platform (`Commands` in SwiftUI, `XamlUICommand` in WinUI, `GAction` in GTK) rather than wiring menus and buttons separately.

### 11.3 Layout state

Stored as one object, saved on every change:

```
{ openPaneIds: [], paneWidths: {}, graphSlimWidth, panelCollapsed: { p1..p4 },
  railCollapsed: { left, right }, scopeMode,            // MuxLayoutState [package]
  windowSize, focusedProjectId, focusedPaneId, graphFocus, routerQueue }   // added
```

Undo and redo are snapshots of this object (50 steps); since phase 3 the same history also holds board edits, each as its own step (graph node moves were removed in revision 2). Rails also have a transient "collapsed because the window is narrow" flag that is not saved; it is part of each undo step so undoing an expand at a narrow width collapses the rail again.

### 11.4 Shortcuts the browser reserves

A browser keeps some chords for itself, so the prototype adds aliases. The native apps use the bindings in the shortcut table of `01-discovery-and-strategy.md` section 6.2 only.

| Command | Native (macOS / Windows, Linux) | Prototype alias |
|---|---|---|
| New Terminal | Cmd+T / Ctrl+Shift+T | Alt+T |
| Spawn Agent | Shift+Cmd+N / Ctrl+Shift+N | Alt+N |
| Detach Pane | Cmd+W / Ctrl+Shift+W | Alt+W |
| Focus Router | Cmd+L / Ctrl+Shift+L | Alt+L |
| Settings | Cmd+, / Ctrl+, | Alt+, |
| Focus Pane 1–9 | Cmd+1–9 / Alt+1–9 | Ctrl+1–9 (macOS only) |
| Focus Next / Previous Region | Alt+Cmd+→ / ← · Ctrl+Alt+→ / ← | F6 / Shift+F6 (kept in the native apps on Windows and Linux, where F6 is the convention) |
| Quit | Cmd+Q / Alt+F4 / Ctrl+Q | Use the window's close button |

Copy and Paste are never intercepted; the browser (and later the OS) handles them.

### 11.5 Keyboard and focus (phase 2 additions)

- **Regions**: Panel 1, Panel 2, graph, each pane, router, Panel 3, Panel 4 (a collapsed rail counts as one region, its bar). Focus Next / Previous Region walks them in visual order and mirrors in RTL.
- **One Tab stop per group**: menu bar, window-size selector, each list, the project bar, each pane header, the graph's tree, the dock, each collapsed rail bar. Arrow keys move inside.
- **Focus is never lost on re-render.** Every re-rendered control carries a stable key; after a render, focus returns to the same logical control, or to centre stage if it no longer exists.
- **After an action, focus goes somewhere useful**: opening a pane focuses its terminal; detaching focuses the neighbouring pane or the graph; collapsing a rail focuses its bar; collapsing a panel focuses its header; closing a dialog returns to the opener.
- **Messages** go to one polite live region in the status bar; errors that need action use an `alert` banner.
- **Headings**: the project name is the page's `h1`; each pane title is an `h2`.

### 11.6 Results of the automated checks (phase 2)

`node tools/qa-phase2.js`: 121 checks in headless Chrome, all passing. They cover the three title bars, window sizes and automatic rail collapse, panel and rail collapse with undo and redo, opening, resizing, moving and detaching panes, persistence across reload, the palette, menus and context menus by keyboard, the Spawn dialog including the rolled-back failure, End Session, all eight screen states, retry with backoff, the offline queue, crash recovery, the update banner, the Windows rule that a terminal keeps Ctrl+Z, RTL, pseudo-localization, 150% text at the minimum window, Tab-stop integrity, and 24px minimum targets. Panel collapse measured under 100ms (context package target).

Not covered by automation, and to check by hand: screen-reader output (VoiceOver, Narrator, Orca), real forced-colours rendering on Windows, and HiDPI/multi-monitor behaviour, which a browser tab cannot reproduce. The native rule for multi-monitor is in `03-screens-and-flows.md` section 1.1.

---

## 12. Screens (phase 3)

`css/screens.css` + `js/screens/*.js`. The specification is `fable/docs/03-screens-and-flows.md`; this section is how the screens are put together and what a native developer should carry over.

### 12.1 How screens plug into the shell

The shell (`app.js`) owns layout, commands, undo and persistence. Each screen file registers functions on `Talos.screens`, and the shell calls them where content belongs: `p1`–`p4(body)` for the panels, `graph(el, { slim, project })`, `strip()` and `paneMap()`, `board(body, project)`, `routerSubmit()`, `openSettings()`, `openAddProject()`, `openApproveAll()`, `act(name)` for buttons in empty states and banners, `addEvent(project, agent, message)`, `nodeMenu(session)`. The screens use the shell through `Talos.shell` (state readers such as `sessionsOf` and `pendingApprovals`; actions such as `openPane`, `focusProject`, `record` for undo, `takeReject` for a simulated core rejection). A native port needs the same separation: a shell that owns windows, commands and history, and views that render state and call actions.

### 12.2 What is real and what is simulated

| Part | In the prototype | In the native app |
|---|---|---|
| Board cards, added projects, node positions, notification and update preferences | Real behaviour, saved in `localStorage` under `talos.prototype.data.v1` | Owned by the core (cards, projects) or by the app's preferences. Question 23. |
| Approvals | Real behaviour on mock requests; a decision changes the agent's status | A decision is sent to the core; the CLI's own prompt resolves too. |
| Events | 600 seeded events; one new event about every 7 seconds from a running agent; token and context numbers move with them | The core's event stream. |
| Folder picker, notification permission, log folder, release notes | Stand-in dialogs that say they are stand-ins | The system picker, the system permission prompt, Finder / File Explorer / the file manager, real notes. |
| Core rejecting a change | Simulate ▸ Core Rejects the Next Change (applies to the next approval or board edit) | A real error from the core, with its reason. |
| Board loading | 450ms of skeleton the first time a board opens | Load on first show; keep the skeleton only if loading takes longer than about 200ms. |

### 12.3 Behaviours worth copying exactly

- **One Tab stop per collection, everywhere.** Projects, the session tree, the event list, approval cards, graph nodes, the dock, pane map chips and board cards are each one Tab stop with arrow keys inside. Buttons that belong to a card (Approve, Deny, Dispatch) are in the Tab order only while that card has focus.
- **Every drag has a keyboard equivalent with the same result and the same undo step**: board card (Alt+Arrow, or Move To in its menu), pane (Move Pane Left / Right). Graph nodes are no longer dragged (section 13). Esc cancels a drag in progress.
- **Spatial arrow keys in the graph.** The next node is the nearest one whose centre lies within a cone of about 63° of the arrow's direction. Up and Down fall back to the nearest node on that side, so no node is a dead end. The dock is part of the same space. Home, End and typing a name were added in revision 2 (section 13).
- **Optimistic, with rollback.** Approve, Deny and every board edit show at once. A rejection restores the previous state, explains itself in a toast, and never enters the undo history.
- **Enter in a dialog field performs the dialog's main action.** Destructive buttons (Delete Card) are never the default button. (The QA run caught exactly this bug.)
- **The Event Bus keeps its place.** While scrolled away from the newest event, new events do not move the list; a "N new events" button returns to the top. Bursts are drawn once per frame.
- **The router never sends on a suggestion.** Enter completes an open suggestion; the next Enter sends. A `!command` names its project, folder and "new terminal" before it can be sent. What was typed is kept whenever something is refused.
- **Colour is never the only signal**: context use has a line of text at 75% and 90%; the scope card's numbers carry their glyphs; a live edge is also marked by the live block on its node.

### 12.4 Keys added in phase 3

| Where | Key | Result |
|---|---|---|
| Graph node | Arrow keys | Nearest node in that direction |
| Graph node | Home · End · letters | First node · last node · the node whose name starts with what was typed |
| Graph node | Enter | Open or focus its pane |
| Graph node, or a focused agent pane | Shift+Cmd+E (Ctrl+Shift+E) | Show Activity, and back |
| Activity list | Arrows, Page Up/Down, Home, End · Enter · Esc | Move · show that moment in the pane · back to the project |
| Board card | Arrow keys, Home, End | Move focus |
| Board card | Alt+Arrow | Move the card |
| Board card | Enter · Delete | Open · delete |
| Board | N | New card |
| Approval card | A · D | Approve · deny |
| Event list | Arrows, Page Up/Down, Home, End · Enter | Move · open the agent's pane |
| Router | Up/Down · Enter/Tab · Esc | Suggestions or history · complete · close, clear, leave |

Single-letter keys (A, D, N) act only while a card or the board itself has focus, never while typing, and are listed in Settings ▸ Keyboard. Alt+Left and Alt+Right are the browser's Back and Forward on Windows and Linux; the prototype takes them only while a node or card has focus. Check that these do not collide with platform conventions before porting.

### 12.5 Results of the automated checks (phase 3)

`node tools/qa-phase3.js`: 166 checks in headless Chrome, all passing. They cover each panel's content, keyboard and states; the virtualized event list including a 200-event burst (drawn once, in under 100ms) and 20,000 events; approvals by keyboard and pointer, the simulated rejection and Approve All; graph edges, spatial arrow keys, moving nodes by keyboard and by dragging, persistence and Reset Layout; the scope card; the pane map and dragging a pane; the board by keyboard and pointer including undo, redo, the card dialog, delete with Undo, Dispatch with a failed start, rejection, persistence and the narrow layout; the router's suggestions, commands, history and refusals in the denied, error, loading and first-run states; Settings; Add Project including its three refusals; the permission-denied recovery; every screen state with a board and a terminal open; one Tab stop per collection; 24px targets; accessible names; duplicate ids; dark, high contrast, compact, right-to-left, pseudo-localization, and 150% text at the minimum window.

`qa-phase2.js` (121) and `qa-phase1.js` (95) still pass after the phase 3 changes; `lint-tokens.js` reports no hard-coded values in any stylesheet; `contrast-check.js` passes 146 pairs in each of the three themes.

Not covered by automation: the same list as section 11.6, plus pointer dragging on a touch screen or with a pen.

### 12.6 Screen pieces in the showcase

`showcase.html` has a "Screen pieces" section (it loads `css/screens.css` as well) with the four pieces that belong to one screen each, every state forced side by side:

| Piece | States shown |
|---|---|
| Approval card | Default; long command scrolling inside the card; offline with a networked agent (note, decisions disabled); core disconnected (decisions disabled) |
| Board card | Future Plans with Dispatch; linked agent running; title cut at 2 lines and description at 3; agent still connecting; read-only; dragging; loading skeleton; empty-column drop target |
| Scope card | All projects; one project; all zeros. The All / Workspace / Project control is live and recounts. |
| Graph node | Added in revision 2: function and driver on line 2; the agent whose activity is shown; projects in focus (240), passive (176) and inactive (120). |
| Graph tree as an outline | The narrow column: two levels, rails and ticks, a live tick, a terminal without a tick, pane 1 focused. Up and Down move between nodes. |
| Activity row | Waiting, completed and error results in a 264 column. Arrow keys move the selection. |
| Event row | Current-project list and All list (project name leads; a long message is cut with the full text in its title). Arrow keys move the selection. |

The markup is the same as the screens produce. Keyboard behaviour is the same (one Tab stop per group, arrow keys between cards, A and D on an approval card), but actions answer with a toast that says what the app would do instead of changing data. `qa-phase1.js` has 18 checks for this section.

## 13. Graph revision 2

Full specification: `fable/docs/09-graph-revision.md`. This section lists what a reader of sections 1 to 12 must unlearn, and what the checks now cover.

### 13.1 What replaces what

| Sections 1 to 12 say | Now |
|---|---|
| Nodes have positions (`pos`, `slimPos`) and can be dragged, nudged with Alt+Arrow, and reset | The tree lays itself out. `pos`, `slimPos`, `data.nodePos`, Reset Layout and Move Node are gone. |
| The dock shows the focused orchestrator and up to four background ones | The dock shows every project that fits, at three sizes by state, in Panel 1 order |
| The slim graph is a flat spine | The slim graph is the same tree as an outline with rails |
| A node is a toggle button (`aria-pressed`) in a toolbar | A node is a tree item (`aria-selected` = pane open, `aria-current` = pane focused) with level and position |
| Scope: User, Org, Project | Scope: All, Workspace, Project. A saved "user" loads as "all", "org" as "workspace". |
| Layout state has no graph level | `graphZoom`: the session whose activity is shown, or null |

### 13.2 Structure

```text
.graph                      full
  .graph__top               scope card
  .graph__scroll
    svg.graph__edges        drawn from layout offsets; aria-hidden
    .graph__canvas
      .gtree[role=tree]     .branch > .gnode > button.node[role=treeitem] (+ .gnode__action), .branch__kids[role=group]
      .graph__dock          button.node.node--project.node--focus | --passive | --inactive, "N more projects"
.graph.graph--slim          outline: .graph__spine > .gtree, .graph__foot (project node, project switcher)
.graph.graph--slim.graph--agent
  .graph__bar               Back
  .graph__lineage > .gtree  the agent, its ancestors and sub-agents
  section.activity          head, then .vlist#activity-list[role=listbox] of .event.event--action
```

`[data-tree="up" | "down"]` on `<html>` (test toolbar) flips the growth direction; the markup order follows it so reading order matches the screen.

### 13.3 Data added to the mock

| Field | Meaning |
|---|---|
| `Project.workspaceId`, `mock.workspaces` | A project belongs to exactly one workspace (OQ-05) |
| `Session.fn` | The function the agent was spawned for; `null` for a terminal |
| `Session.hooks` | Whether its CLI reports actions. In the product this comes from the provider's data file. |
| `mock.actions[sessionId]` | `{ id, at, kind, detail, result }`, newest first. `kind`: command, edit, read, tool, approval, spawn, message. `result`: done, error, waiting, running. |

These are generated after the original seeded data from a second generator, so every earlier count is unchanged.

### 13.4 Native mapping

- The tree is a custom layout: one row per level, a parent centred over its children, fixed node widths that follow the text size. Edges are a drawing layer under the nodes.
- Expose it as an outline to assistive technology (macOS: `AXOutline` with rows and disclosure levels; Windows: `Tree` and `TreeItem` with `Level`, `PositionInSet`, `SizeOfSet`; GTK: `tree` and `tree-item`).
- The activity list is a recycling list with fixed 44 rows, like the Event Bus.
- Motion: animate position and opacity only; follow the system's reduced-motion setting.

### 13.5 Results of the automated checks

Run on this revision, in headless Chrome:

| Tool | Result |
|---|---|
| `qa-phase1.js` | 101 checks (6 new: project sizes, outline tree, activity rows) |
| `qa-phase2.js` | 122 checks (1 new: the only buttons hidden from assistive technology are the nodes' pointer shortcuts) |
| `qa-phase3.js` | 231 checks. The graph block was rewritten: tree semantics and names, geometry of the tree and the outline, the three project sizes and their second signals, dock order, arrow keys, Home, End, typing a name, Show Activity by pointer, shortcut and menu, the activity list (virtualized at 480 rows, keys, Show in Pane, Back to Live, the row menu), its empty, no-hooks, partial and paused states, persistence, motion on and off, the tree growing down, the three scope levels and the migration of a saved scope. |
| `lint-tokens.js` | No hard-coded values |
| `contrast-check.js` | All pairs pass in the three themes (no colour was added) |

Not covered by automation: the same list as sections 11.6 and 12.5.
