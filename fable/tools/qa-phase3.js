/* Phase 3 QA: the screens. Loads index.html in headless Chrome and exercises
   the four panels, the graph extras, the pane map, the board, the router,
   Settings, Add Project and every screen state. Screenshots go to .qa/.
   Development aid only. */
const path = require("path");
const { launch } = require("./cdp");
const base = "file://" + encodeURI(path.resolve(__dirname, "../prototype/index.html"));
const out = path.resolve(__dirname, "../.qa");
const results = [];
const check = (name, ok, detail) => { results.push({ name, ok: !!ok, detail }); if (process.env.QA_TRACE) console.error((ok ? "ok   " : "FAIL ") + name + (ok || detail == null ? "" : "  [" + detail + "]")); };

const ALT = 1, CTRL = 2, META = 4, SHIFT = 8;
const q = (s) => JSON.stringify(s);

(async () => {
  const b = await launch({ width: 1560, height: 1010 });
  const ev = (expr) => b.eval(expr);
  const set = async (k, v) => { await ev(`(Talos.settings.set(${q(k)}, ${q(v)}), 1)`); await b.sleep(150); };
  const count = (sel) => ev(`document.querySelectorAll(${q(sel)}).length`);
  const text = (sel) => ev(`(() => { const n = document.querySelector(${q(sel)}); return n ? n.textContent : null; })()`);
  const focus = (sel) => ev(`(document.querySelector(${q(sel)}).focus(), 1)`);
  const active = (attr) => ev(`document.activeElement ? document.activeElement.getAttribute(${q(attr || "data-fk")}) : null`);
  const status = () => text("#status-msg");
  const fresh = async (query, keep) => {
    await b.goto(base + "?" + query);
    if (!keep) { await ev("localStorage.clear()"); await b.goto(base + "?" + query + "&r=1"); }
    await b.sleep(200);
    await ev("(Talos.screens.stopTicker(), 1)");
  };
  const closeToasts = () => ev("(document.querySelectorAll('.toast [data-toast-close]').forEach((n) => n.click()), 1)");
  const noOverflow = (sel) => ev(`(() => { const n = document.querySelector(${q(sel)}); return !n || n.scrollWidth <= n.clientWidth + 1; })()`);
  const drag = async (from, to, steps = 6) => {
    await b.mouse("mouseMoved", from.x, from.y, { buttons: 0 });
    await b.mouse("mousePressed", from.x, from.y);
    for (let i = 1; i <= steps; i++) await b.mouse("mouseMoved", from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps);
    await b.sleep(60);
    await b.mouse("mouseReleased", to.x, to.y);
    await b.sleep(150);
  };
  const rect = (sel) => ev(`(() => { const n = document.querySelector(${q(sel)}); if (!n) return null; const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, left: r.left, top: r.top, right: r.right, bottom: r.bottom, w: r.width, h: r.height }; })()`);
  const tasks = (col) => ev(`Talos.mock.tasks.filter((k) => k.projectId === 'p2'${col ? ` && k.column === ${q(col)}` : ""}).length`);

  try {
    await b.size(1560, 1010);
    await fresh("theme=light&platform=macos");
    check("no errors on load", b.errors.length === 0, b.errors.join(" | ").replace(/\s*\n\s*/g, " <- "));
    const missing = await ev("(document.body.innerText.match(/\\b(app|cmd|menu|status|action|test)\\.[a-z][\\w-]*(\\.[\\w-]+)+\\b/g) || []).filter((m) => !/\\.(ts|js|css|html|md|sql)$/.test(m)).join(', ')");
    check("no missing string keys shown", missing === "", missing);

    /* ------------------------------------------------------------- Panel 1 */
    check("P1: three groups (Focused, Background, Inactive)", (await count("#panel-1-body [role=group]")) === 3);
    check("P1: focused row shows branch, PTY count and task progress", await ev("(() => { const r = document.querySelector('#panel-1-body [data-value=p2]'); return /feat\\/pane-strip/.test(r.textContent) && /5 PTYs/.test(r.textContent) && /of 30 tasks completed/.test(r.querySelector('.progress').getAttribute('aria-label')); })()"));
    check("P1: one Tab stop in the list", (await ev("[...document.querySelectorAll('#panel-1-body [role=option]')].filter((n) => n.tabIndex === 0).length")) === 1);
    await focus("#panel-1-body [data-value=p2]");
    await b.key("ArrowDown"); await b.key("Enter");
    check("P1: Arrow + Enter focuses the next project", (await ev("Talos.app.layout.focusedProjectId")) === "p3" && /Focused kiln-infra/.test(await status()));
    await ev("(Talos.app.focusProject('p2', true), 1)");

    /* ------------------------------------------------------------- Panel 2 */
    check("P2: tree with the subagent nested under its harness", (await count("#panel-2-body [role=tree]")) === 1 && (await count("#panel-2-body [data-value=s3] [role=group] [data-value=s4]")) === 1);
    await focus("#panel-2-body [data-value=s3]");
    await b.key("ArrowLeft");
    check("P2: Left collapses a harness", (await ev("document.querySelector('#panel-2-body [data-value=s3]').getAttribute('aria-expanded')")) === "false");
    await b.key("ArrowRight");
    await b.clickOn("#p2-scope [data-value=all]");
    check("P2: All groups sessions by project", (await count("#panel-2-body [role=tree] > [role=treeitem]")) >= 5 && (await ev("document.querySelector('#panel-2-body [data-value=p2]').getAttribute('aria-expanded')")) === "true");
    check("P2: the filter keeps keyboard focus after re-render", (await active()) === "p2-scope:all");
    await b.clickOn("#p2-scope [data-value=current]");

    /* ------------------------------------------------------------- Panel 3 */
    const setsize = await ev("+document.querySelector('.event').getAttribute('aria-setsize')");
    const drawn = await count(".event");
    check("P3: list is virtualized (rows in DOM < rows in data)", drawn < setsize && drawn < 40, drawn + " of " + setsize);
    await focus("#p3-list");
    await b.key("ArrowDown"); await b.key("ArrowDown");
    check("P3: arrows move the active row", await ev("document.getElementById(document.getElementById('p3-list').getAttribute('aria-activedescendant')).getAttribute('data-index') === '2'"));
    await b.key("End");
    check("P3: End jumps to the last row and scrolls to it", await ev("(() => { const l = document.getElementById('p3-list'); const a = document.getElementById(l.getAttribute('aria-activedescendant')); return +a.getAttribute('data-index') === +a.getAttribute('aria-setsize') - 1 && l.scrollTop > 0; })()"));
    await ev("(Talos.screens.addEvent('p2', 's2', 'qa event one'), Talos.screens.addEvent('p2', 's2', 'qa event two'), 1)");
    await b.sleep(60);
    check("P3: scrolled away, new events show a pill instead of jumping", (await text("#p3-pill")) === "2 new events" && await ev("document.getElementById('p3-list').scrollTop > 0"));
    await b.clickOn("#p3-pill");
    check("P3: the pill returns to the newest event", await ev("document.getElementById('p3-list').scrollTop === 0 && document.getElementById('p3-pill').hidden && /qa event two/.test(document.querySelector('.event').textContent)"));
    await focus("#p3-filter");
    await b.type("qa event");
    check("P3: filter narrows the list and announces the count", (await ev("+document.querySelector('.event').getAttribute('aria-setsize')")) === 2 && (await active()) === "p3:filter");
    await b.type("zzz");
    check("P3: no match shows an empty state with Clear Filter", (await count(".event")) === 0 && /No events match/.test(await text("#panel-3-body .p3__empty")) && (await count("[data-act=p3-clear]")) === 1);
    await b.clickOn("[data-act=p3-clear]");
    check("P3: Clear Filter restores the list and focuses the field", (await ev("+document.querySelector('.event').getAttribute('aria-setsize')")) === setsize + 2 && (await active()) === "p3:filter");
    await b.clickOn("#p3-scope [data-value=all]");
    check("P3: All shows events from every project", (await ev("+document.querySelector('.event').getAttribute('aria-setsize')")) > setsize + 2);
    await b.clickOn("#p3-scope [data-value=current]");
    await focus("#p3-list");
    await b.key("Home"); await b.key("Enter");
    await b.sleep(400);
    check("P3: Enter on an event opens its agent's pane", (await count("#strip .pane[data-pane=s2]")) === 1);
    const c3 = await rect("#p3-list .event");
    await b.click(c3.x, c3.y, { button: "right" });
    check("P3: context menu has Open Agent Pane, Copy Message, Copy Link", (await ev("[...document.querySelectorAll('.menu [role=menuitem]')].map((n) => n.querySelector('.menu__label').textContent).join('|')")) === "Open Agent Pane|Copy Message|Copy Link to Agent");
    await b.key("Escape");
    await ev("(Talos.app.run('detach'), 1)");
    await closeToasts();

    /* ------------------------------------------------------------- Panel 4 */
    check("P4: 7 approval cards, oldest first, one Tab stop", (await count(".approval")) === 7 && (await ev("[...document.querySelectorAll('.approval')].filter((n) => n.tabIndex === 0).length")) === 1);
    check("P4: each card shows the full command and where it runs", await ev("[...document.querySelectorAll('.approval')].every((n) => n.querySelector('.approval__cmd').textContent.length > 3 && /pts\\//.test(n.querySelector('.approval__target').textContent))"));
    check("P4: only the focused card's buttons are in the Tab order", (await ev("[...document.querySelectorAll('.approval button')].filter((n) => n.tabIndex === 0).length")) === 3);
    await focus(".approval");
    const firstId = await active("data-approval");
    await b.key("ArrowDown");
    check("P4: Arrow Down moves to the next card", (await active("data-approval")) !== firstId);
    await b.key("ArrowUp");
    await b.key("a");
    check("P4: A approves the focused request", (await count(".approval")) === 6 && (await text("#panel-4-count")) === "6" && /Approved for/.test(await status()));
    check("P4: focus moves to the next card", (await ev("document.activeElement.classList.contains('approval')")));
    await b.key("d");
    check("P4: D denies the focused request", (await count(".approval")) === 5 && /Denied for/.test(await status()));
    check("P4: decisions appear under Recent", (await count(".recent > li")) >= 2);
    const depth0 = await ev("Talos.app.undoDepth()");
    await ev("(Talos.app.rejectNext(), 1)");
    await b.clickOn(".approval [data-decide=approved]");
    check("P4: optimistic approve shows at once", (await count(".approval")) === 4);
    await b.sleep(900);
    check("P4: a rejected decision rolls back with an explanation", (await count(".approval")) === 5 && /Could not approve/.test(await text(".toast--danger")));
    check("P4: approvals are not undo steps", (await ev("Talos.app.undoDepth()")) === depth0);
    await closeToasts();
    check("P4: rig telemetry lists the project's agents with a labelled context bar", (await count(".tele tbody tr")) === 4 && await ev("[...document.querySelectorAll('.tele [role=progressbar]')].every((n) => n.getAttribute('aria-label') && n.getAttribute('aria-valuenow'))"));
    check("P4: high context use is stated in words, not only colour", await ev("[...document.querySelectorAll('.tele tbody tr')].filter((r) => +r.querySelector('[role=progressbar]').getAttribute('aria-valuenow') >= 75).every((r) => !r.querySelector('[data-tele-warn]').hidden && /used/.test(r.querySelector('[data-tele-warn]').textContent))"));
    await b.shot(out + "/p3-01-panels.png");
    await ev("(Talos.app.run('approve-all'), 1)");
    await b.sleep(200);
    check("Approve All: dialog lists every command; Cancel has focus", (await count("dialog[open] .approve-list > li")) === 5 && (await ev("document.activeElement.textContent")) === "Cancel");
    await b.shot(out + "/p3-02-approve-all.png");
    await b.key("Escape");
    check("Approve All: Esc cancels, nothing approved", (await count(".approval")) === 5);
    await ev("(Talos.app.run('approve-all'), 1)");
    await b.sleep(200);
    await ev("(document.querySelector('dialog[open] button[value=confirm]').click(), 1)");
    await b.sleep(200);
    check("Approve All: confirm approves all and shows the empty state", (await count(".approval")) === 0 && /Nothing needs you/.test(await text("#panel-4-body")) && (await ev("document.getElementById('panel-4-count').hidden")));
    await closeToasts();

    /* --------------------------------------------------------------- graph */
    await fresh("theme=light&platform=macos");
    check("graph: one edge per agent (3 harnesses + 1 subagent), none for the terminal", (await count(".graph__edge")) === 4 && (await count(".graph__edge--live")) >= 1);
    check("graph: edges are hidden from assistive technology", (await ev("document.querySelector('.graph__edges').getAttribute('aria-hidden')")) === "true");
    check("graph: nodes and dock are one Tab stop each", (await ev("[...document.querySelectorAll('.graph__nodes > button')].filter((n) => n.tabIndex === 0).length")) === 1 && (await ev("[...document.querySelectorAll('.graph__dock > button')].filter((n) => n.tabIndex === 0).length")) === 1);
    await focus("#graph [data-node=s3]");
    await b.key("ArrowDown");
    const below = await active();
    check("graph: Arrow Down moves to the nearest node below", below === "node:s4" || below === "node:s2", below);
    await b.key("ArrowDown"); await b.key("ArrowDown");
    check("graph: arrows reach the orchestrator dock", /^orch:/.test(await active()), await active());
    await b.key("ArrowUp");
    check("graph: Arrow Up returns to the nodes", /^node:/.test(await active()));
    await focus("#graph [data-node=s1]");
    const x0 = await ev("Talos.mock.sessionById.s1.pos.x");
    await b.key("ArrowRight", { mods: ALT });
    check("graph: Alt+Arrow moves the node and keeps focus on it", (await ev("Talos.mock.sessionById.s1.pos.x")) > x0 && (await active()) === "node:s1" && /Moved design agent/.test(await status()));
    check("graph: Reset Layout becomes available", (await ev("document.querySelector('[data-act=reset-layout]').getAttribute('aria-disabled')")) === null);
    await b.key("z", { mods: META });
    check("graph: undo puts the node back", (await ev("Talos.mock.sessionById.s1.pos.x")) === x0);
    const n1 = await rect("#graph [data-node=s1]");
    await drag({ x: n1.x, y: n1.y }, { x: n1.x + 90, y: n1.y - 60 });
    const n2 = await rect("#graph [data-node=s1]");
    check("graph: dragging moves a node and does not open its pane", Math.abs(n2.x - n1.x - 90) < 4 && Math.abs(n2.y - n1.y + 60) < 4 && (await count("#strip .pane")) === 0, JSON.stringify([n1.x, n2.x, n1.y, n2.y]));
    await fresh("theme=light&platform=macos", true);
    const n3 = await rect("#graph [data-node=s1]");
    check("graph: the position survives a reload", Math.abs(n3.x - n2.x) < 2 && Math.abs(n3.y - n2.y) < 2);
    await b.clickOn("[data-act=reset-layout]");
    const n4 = await rect("#graph [data-node=s1]");
    check("graph: Reset Layout restores the original place and keeps focus", Math.abs(n4.x - n1.x) < 2 && (await active()) === "g:reset");
    const nm = await rect("#graph [data-node=s2]");
    await b.click(nm.x, nm.y, { button: "right" });
    check("graph: node menu offers Move Node", await ev("[...document.querySelectorAll('.menu [role=menuitem]')].some((n) => n.textContent.includes('Move Node'))"));
    await b.key("Escape");

    check("scope card: Project scope shows this project's counts", (await ev("[...document.querySelectorAll('.scope__num')].map((n) => n.textContent.trim()).join(',')")) === "1,2,9");
    await b.clickOn("#scope-mode [data-value=user]");
    check("scope card: User scope shows all projects and the status bar follows", (await ev("+document.querySelector('.scope__count--attention .scope__num').textContent")) === 7 && (await ev("Talos.app.layout.scopeMode")) === "user" && (await active()) === "scope:user");
    await b.clickOn("[data-act=scope-approvals]");
    check("scope card: the approvals count moves focus to Panel 4", await ev("document.activeElement.classList.contains('approval')"));
    await b.clickOn("[data-act=scope-running]");
    check("scope card: the running count focuses a running session in Panel 2", await ev("document.activeElement.getAttribute('role') === 'treeitem' && Talos.mock.sessionById[document.activeElement.getAttribute('data-value')].status === 'running'"));
    await b.clickOn("#scope-mode [data-value=project]");
    await b.shot(out + "/p3-03-graph.png");
    await b.clickOn("[data-act=scope-done]");
    check("board: skeleton cards while the board loads", (await count("[data-board] .kcard--skeleton")) >= 6);
    await b.sleep(700);
    check("scope card: the completed count opens the board on Completed", (await count("#strip [data-board=p2]")) === 1 && await ev("document.activeElement.classList.contains('kcard') && document.activeElement.closest('.kcol').getAttribute('data-col') === 'done'"));

    /* --------------------------------------------------------------- board */
    check("board: four columns with 30 cards", (await count(".kcol")) === 4 && (await count(".kcard")) === 30 && (await ev("[...document.querySelectorAll('.kcol__head')].map((n) => n.firstElementChild.textContent).join('|')")) === "Future Plans|Building|Review|Completed");
    check("board: one Tab stop for the cards", (await ev("[...document.querySelectorAll('.kcard')].filter((n) => n.tabIndex === 0).length")) === 1);
    check("board: all four columns are visible without sideways scrolling in the default window", await noOverflow(".board__cols") && await noOverflow("#strip"));
    await focus("[data-list=future] .kcard");
    const cardId = await active("data-card");
    await b.key("ArrowDown");
    check("board: Arrow Down moves to the next card", (await active("data-card")) !== cardId && (await ev("document.activeElement.closest('.kcol').getAttribute('data-col')")) === "future");
    await b.key("ArrowUp"); await b.key("ArrowRight");
    check("board: Arrow Right moves to the next column", (await ev("document.activeElement.closest('.kcol').getAttribute('data-col')")) === "in_progress");
    await b.key("ArrowLeft");
    const f0 = await tasks("future"), bld0 = await tasks("in_progress");
    await b.key("ArrowRight", { mods: ALT });
    check("board: Alt+Right moves the card to Building, announces it, keeps focus", (await tasks("future")) === f0 - 1 && (await tasks("in_progress")) === bld0 + 1 && /Moved to Building, position 1 of/.test(await status()) && (await active("data-card")) === cardId);
    await b.key("ArrowDown", { mods: ALT });
    check("board: Alt+Down reorders inside the column", /Moved to Building, position 2 of/.test(await status()));
    await b.key("z", { mods: META }); await b.key("z", { mods: META });
    check("board: two undos put the card back", (await tasks("future")) === f0 && (await ev(`Talos.mock.tasks.filter((k) => k.projectId === 'p2' && k.column === 'future')[0].id`)) === cardId);
    check("board: focus stays on the card after undo", (await active("data-card")) === cardId);
    await b.key("z", { mods: META | SHIFT });
    check("board: redo moves it again", (await tasks("in_progress")) === bld0 + 1);
    await b.key("z", { mods: META });

    await b.key("Enter");
    await b.sleep(150);
    check("board: Enter opens the card dialog with its values", (await count("dialog[open] #card-title")) === 1 && (await ev("document.getElementById('card-title').value.length")) > 0 && (await active("id")) === "card-title");
    await ev("(document.getElementById('card-title').value = '', 1)");
    await ev("(document.querySelector('dialog[open] button[value=confirm]').click(), 1)");
    check("board: an empty title is refused with a message next to the field", (await count("dialog[open]")) === 1 && (await ev("!document.getElementById('card-title-err').hidden && document.getElementById('card-title').getAttribute('aria-invalid') === 'true'")));
    await b.type("Renamed by QA");
    await b.key("Enter");
    await b.sleep(150);
    check("board: saving updates the card and returns focus to it", (await text(`[data-card=${cardId}] .kcard__title`)) === "Renamed by QA" && (await active("data-card")) === cardId);
    await b.key("n");
    await b.sleep(150);
    check("board: N opens New card", /New card/.test(await text("dialog[open] .dialog__title")));
    await b.type("Card from QA");
    await b.key("Enter");
    await b.sleep(150);
    check("board: a new card lands at the top of Future Plans with focus", (await tasks()) === 31 && (await text("[data-list=future] .kcard .kcard__title")) === "Card from QA" && await ev("document.activeElement.querySelector('.kcard__title').textContent === 'Card from QA'"));
    await b.key("Delete");
    await b.sleep(150);
    check("board: Delete removes the card, offers Undo, moves focus to a neighbour", (await tasks()) === 30 && (await count(".toast [data-toast-action]")) === 1 && await ev("document.activeElement.classList.contains('kcard')"));
    await ev("(document.querySelector('.toast [data-toast-action]').click(), 1)");
    await b.sleep(150);
    check("board: Undo in the toast brings it back", (await tasks()) === 31);
    await closeToasts();

    const from = await rect("[data-list=future] .kcard");
    const to = await rect("[data-list=review]");
    const rev0 = await tasks("review");
    await drag({ x: from.x, y: from.top + 12 }, { x: to.x, y: to.top + 20 });
    check("board: dragging a card to Review moves it", (await tasks("review")) === rev0 + 1 && /Moved to Review, position 1 of/.test(await status()), await status());
    await b.key("z", { mods: META });

    await ev("(Talos.app.rejectNext(), 1)");
    await focus("[data-list=future] .kcard");
    const fr = await tasks("future");
    await b.key("ArrowRight", { mods: ALT });
    check("board: a move shows at once (optimistic)", (await tasks("future")) === fr - 1);
    await b.sleep(900);
    check("board: a rejected move rolls back and says why", (await tasks("future")) === fr && /Could not move the card/.test(await text(".toast--danger")));
    await closeToasts();

    await b.clickOn("[data-list=future] .kcard [data-dispatch]");
    await b.sleep(200);
    check("Dispatch: opens Spawn Agent prefilled from the card", (await count("dialog[open] #spawn-name")) === 1 && (await ev("document.getElementById('spawn-task').value.length")) > 3 && (await ev("document.getElementById('spawn-name').value.length")) > 0);
    const disp = await ev("document.querySelector('[data-list=future] .kcard').getAttribute('data-card')");
    await ev("(document.getElementById('spawn-name').value = 'fail', 1)");
    await ev("(document.querySelector('dialog[open] button[value=confirm]').click(), 1)");
    await b.sleep(300);
    check("Dispatch: the card moves to Building and links the agent at once", (await ev(`Talos.mock.tasks.find((k) => k.id === ${q(disp)}).column`)) === "in_progress" && (await count(`[data-card=${disp}] .kcard__agent`)) === 1);
    await b.sleep(1400);
    check("Dispatch: a failed start puts the card back in Future Plans", (await ev(`(() => { const k = Talos.mock.tasks.find((k) => k.id === ${q(disp)}); return k.column + ':' + k.agentId; })()`)) === "future:null" && (await count(".toast--danger")) === 1);
    await closeToasts();
    await b.shot(out + "/p3-04-board.png");

    await fresh("theme=light&platform=macos", true);
    await b.sleep(600);
    check("board: cards and edits persist across a reload", (await tasks()) === 31 && (await ev("Talos.mock.tasks.some((k) => k.title === 'Renamed by QA')")));

    /* board: narrow pane */
    await ev("document.querySelector('#strip .pane[data-pane^=board] + .splitter').focus()");
    for (let i = 0; i < 12; i++) await b.key("ArrowLeft", { wait: 20 });
    await b.sleep(300);
    const bw = await ev("Math.round(document.querySelector('#strip .pane[data-pane^=board]').getBoundingClientRect().width)");
    check("board: below 560px the columns stack as collapsible sections", bw < 560 && (await count(".is-narrow .kcol__toggle")) === 4 && await noOverflow(".board__cols"), bw);
    await b.clickOn(".kcol[data-col=future] .kcol__toggle");
    check("board: a section collapses and keeps focus on its header", (await ev("document.querySelector('.kcol[data-col=future] .kcol__list').hidden")) && (await active()) === "col:p2:future");
    await b.shot(out + "/p3-05-board-narrow.png");
    await b.clickOn(".kcol[data-col=future] .kcol__toggle");
    await ev("(Talos.app.run('reset-width'), 1)");
    await b.sleep(300);

    /* ---------------------------------------------------------- pane map */
    await ev("(Talos.app.openPane('s1'), Talos.app.openPane('s2'), Talos.app.openPane('s3'), 1)");
    await b.sleep(600);
    check("pane map: appears when the strip overflows, one chip per pane", (await ev("!document.getElementById('panemap').hidden")) && (await count("#panemap [data-pane-chip]")) === 4 && (await count("#panemap [aria-current=true]")) === 1);
    await b.clickOn("#panemap [data-pane-chip='board:p2']");
    await b.sleep(200);
    check("pane map: a chip focuses its pane and becomes current", (await ev("Talos.app.layout.focusedPaneId")) === "board:p2" && (await ev("document.querySelector('#panemap [aria-current=true]').getAttribute('data-pane-chip')")) === "board:p2");
    await b.shot(out + "/p3-06-panemap.png");
    await ev("(Talos.app.run('rail-left'), Talos.app.run('rail-right'), 1)");
    await b.sleep(400);
    await ev("(document.getElementById('strip').scrollLeft = 0, 1)");
    const order0 = await ev("Talos.app.layout.openPaneIds.join()");
    const second = await ev("Talos.app.layout.openPaneIds[1]");
    const a1 = await rect(`#strip .pane[data-pane='${second}'] .toolbar__title`);
    const a0 = await rect(`#strip .pane[data-pane='${order0.split(",")[0]}']`);
    await b.mouse("mouseMoved", a1.x, a1.y, { buttons: 0 });
    await b.mouse("mousePressed", a1.x, a1.y);
    for (let i = 1; i <= 8; i++) await b.mouse("mouseMoved", a1.x + ((a0.left + 20 - a1.x) * i) / 8, a1.y);
    check("pane strip: a drop line shows where the pane will land", (await count("#strip .is-drop-before, #strip .is-drop-after")) === 1 && (await count("#strip .pane.is-dragging")) === 1);
    await b.mouse("mouseReleased", a0.left + 20, a1.y);
    await b.sleep(300);
    check("pane strip: dragging a header reorders the panes (one undo step)", (await ev("Talos.app.layout.openPaneIds[0]")) === second, await ev("Talos.app.layout.openPaneIds.join()"));
    await b.key("z", { mods: META });
    check("pane strip: undo restores the order", (await ev("Talos.app.layout.openPaneIds.join()")) === order0);
    await ev("(Talos.app.run('rail-left'), Talos.app.run('rail-right'), 1)");
    await b.sleep(300);
    await ev("(['s1','s2','s3'].forEach((id) => { Talos.app.openPane(id); Talos.app.run('detach'); }), 1)");
    await b.sleep(300);
    await closeToasts();
    check("pane map: hidden again when the panes fit", await ev("document.getElementById('panemap').hidden"));

    /* -------------------------------------------------------------- router */
    await focus("#router-input");
    await b.type("@he");
    check("router: @ suggests projects and marks the field expanded", (await count("#router-popup [role=option]")) >= 1 && (await ev("document.getElementById('router-input').getAttribute('aria-expanded')")) === "true" && (await ev("document.getElementById('router-input').getAttribute('aria-activedescendant')")) === "router-opt-0");
    await b.key("Enter");
    check("router: Enter completes the suggestion instead of sending", (await ev("document.getElementById('router-input').value")) === "@helios-web " && (await ev("document.getElementById('router-popup').hidden")));
    await b.type("status please");
    await b.key("Enter");
    check("router: a message is sent to the named orchestrator and the field clears", /Sent to the helios-web orchestrator/.test(await status()) && (await ev("document.getElementById('router-input').value")) === "");
    await b.type("/");
    check("router: / lists the five commands with descriptions", (await count("#router-popup [role=option]")) === 5 && /Open the board/.test(await text("#router-popup")));
    await b.shot(out + "/p3-07-router.png", "#stage");
    await b.key("ArrowDown"); await b.key("ArrowDown");
    check("router: arrows move through suggestions", (await ev("document.getElementById('router-input').getAttribute('aria-activedescendant')")) === "router-opt-2");
    await b.key("Escape");
    check("router: Esc closes the suggestions first", (await ev("document.getElementById('router-popup').hidden")) && (await ev("document.getElementById('router-input').value")) === "/");
    await b.key("Escape");
    check("router: a second Esc clears the field", (await ev("document.getElementById('router-input').value")) === "");
    await b.type("/deploy now");
    await b.key("Enter");
    check("router: an unknown command explains itself and keeps the text", /There is no \/deploy command/.test(await text("#router-note")) && (await ev("document.getElementById('router-input').value")) === "/deploy now" && (await ev("document.getElementById('router-input').getAttribute('aria-invalid')")) === "true");
    await b.key("Escape");
    const before = await tasks("future");
    await b.type("/plan ship the offline queue");
    await b.key("Enter");
    check("router: /plan adds a card to Future Plans", (await tasks("future")) === before + 1 && /Added to Future Plans/.test(await status()) && (await text("[data-list=future] .kcard .kcard__title")) === "ship the offline queue");
    await b.type("!npm test");
    check("router: a !command names its target before Enter", (await text("#router-note")) === "Runs in helios-web \u00b7 ~/Developer/helios-web \u00b7 new terminal");
    await b.key("Enter");
    await b.sleep(500);
    check("router: the !command runs in a new terminal pane", await ev("(() => { const p = document.querySelector('#strip .pane.is-focused'); return !!p && /npm test/.test(p.querySelector('.pane__term').textContent); })()"));
    await focus("#router-input");
    await b.key("ArrowUp");
    check("router: Arrow Up recalls the last entry", (await ev("document.getElementById('router-input').value")) === "!npm test");
    await b.key("ArrowUp");
    check("router: and the one before", (await ev("document.getElementById('router-input').value")) === "/plan ship the offline queue");
    await b.key("ArrowDown"); await b.key("ArrowDown");
    check("router: Arrow Down returns to the empty draft", (await ev("document.getElementById('router-input').value")) === "");
    await b.type("@nosuch hello");
    await b.key("Enter");
    check("router: an unknown project is reported", /There is no project named/.test(await text("#router-note")));
    await b.key("Escape");
    await ev("(Talos.app.run('detach'), 1)");
    await closeToasts();

    await set("state", "denied");
    await focus("#router-input");
    await b.type("!ls");
    await b.key("Enter");
    check("router (denied): a !command in an unreadable folder is refused", /cannot run commands in a folder it cannot read/.test(await text("#router-note")) && (await ev("document.getElementById('router-input').value")) === "!ls");
    await b.key("Escape");
    await set("state", "error");
    await focus("#router-input");
    await b.type("hello");
    await b.key("Enter");
    check("router (error): the text is kept and the reason shown", (await ev("document.getElementById('router-input').value")) === "hello" && /Not available until the core reconnects/.test(await text("#router-note")));
    await b.key("Escape");
    await set("state", "loading");
    await focus("#router-input");
    await b.type("hello");
    await b.key("Enter");
    check("router (loading): sending waits for the core", /Waiting for the core/.test(await text("#router-note")));
    await b.key("Escape");
    await set("state", "success");

    /* ------------------------------------------------------------ settings */
    await focus("#stage");
    await ev("(Talos.app.run('settings'), 1)");
    await b.sleep(200);
    check("Settings: five tabs, the selected one has focus", (await count("dialog[open] [role=tab]")) === 5 && (await ev("document.activeElement.getAttribute('aria-selected')")) === "true");
    await b.clickOn("dialog[open] [data-setting=theme] [data-value=dark]");
    check("Settings: theme applies immediately", (await ev("document.documentElement.getAttribute('data-theme')")) === "dark");
    await b.shot(out + "/p3-08-settings-appearance-dark.png");
    await b.clickOn("dialog[open] [data-setting=theme] [data-value=light]");
    await focus("dialog[open] [role=tab][aria-selected=true]");
    await b.key("ArrowRight");
    check("Settings: Arrow Right selects Keyboard and shows the shortcut table", (await ev("document.activeElement.getAttribute('data-value')")) === "keyboard" && (await ev("!document.getElementById('set-panel-keyboard').hidden && document.querySelectorAll('#set-panel-keyboard tbody tr').length > 20")));
    await b.key("ArrowRight");
    check("Settings: Notifications starts with everything off", (await count("#set-panel-notifications .switch__input")) === 4 && (await count("#set-panel-notifications .switch__input:checked")) === 0);
    await b.clickOn("#notify-approval");
    await b.sleep(200);
    check("Notifications: first use explains why before asking", /Allow notifications from Talos/.test(await text("dialog[open].dialog--sm .dialog__title") || ""));
    await ev("(document.querySelector('dialog.dialog--sm[open] button[value=cancel]').click(), 1)");
    await b.sleep(200);
    check("Notifications: refused shows how to turn them on", /Notifications are turned off for Talos/.test(await text("#notify-body")) && (await count("#notify-body [data-notify=open]")) === 1);
    await b.shot(out + "/p3-09-settings-notifications.png");
    await b.clickOn("#notify-body [data-notify=open]");
    await b.clickOn("#notify-approval");
    await b.sleep(200);
    await ev("(document.querySelector('dialog.dialog--sm[open] button[value=confirm]').click(), 1)");
    await b.sleep(200);
    check("Notifications: allowed turns the switch on and keeps focus on it", (await ev("document.getElementById('notify-approval').checked")) && (await active("id")) === "notify-approval");
    await closeToasts();
    await b.clickOn("#set-tab-privacy");
    check("Settings: Privacy states what is and is not logged", /Never logged/.test(await text("#set-panel-privacy")) && /Terminal content/.test(await text("#set-panel-privacy")));
    await b.clickOn("#set-tab-updates");
    await b.clickOn("#set-panel-updates [data-check-updates]");
    await b.sleep(1100);
    check("Settings: Check for Updates reports the result", /up to date|update is ready/i.test(await text(".toast") || ""));
    await closeToasts();
    await b.shot(out + "/p3-10-settings-updates.png");
    await b.key("Escape");
    await b.sleep(150);
    check("Settings: Esc closes and returns focus to the window", (await count("dialog[open]")) === 0 && await ev("document.getElementById('window').contains(document.activeElement)"));
    await ev("(Talos.app.run('settings'), 1)");
    await b.sleep(150);
    check("Settings: reopens on the last tab", (await ev("document.querySelector('dialog[open] [role=tab][aria-selected=true]').getAttribute('data-value')")) === "updates");
    await b.key("Escape");

    /* ------------------------------------------------- first run, add project */
    await fresh("theme=light&platform=macos&state=first-run");
    check("first run: empty workspace with one call to action per region", (await count("#panel-1-body [role=option]")) === 0 && (await count("#graph [data-cmd=add-project]")) === 1 && (await count(".scope")) === 0);
    await focus("#router-input");
    await b.type("hello");
    await b.key("Enter");
    check("first run: the router says what to do first", (await text("#router-note")) === "Add a project first.");
    await b.key("Escape"); await b.key("Escape");
    await b.clickOn("#graph [data-cmd=add-project]");
    await b.sleep(200);
    check("Add Project: dialog opens with a folder preselected", (await count("dialog[open] input[name=folder]")) === 4 && (await ev("document.activeElement.name")) === "folder");
    await b.key("ArrowDown"); await b.key("ArrowDown");
    await b.key("Enter");
    check("Add Project: a folder that is not a Git repository is refused in place", (await count("dialog[open]")) === 1 && /not a Git repository/.test(await text("#add-error")));
    await b.shot(out + "/p3-11-add-project-error.png");
    await b.key("ArrowDown");
    await b.key("Enter");
    check("Add Project: a folder the system protects is refused in place", (await count("dialog[open]")) === 1 && /did not give Talos access/.test(await text("#add-error")));
    await b.key("ArrowUp"); await b.key("ArrowUp"); await b.key("ArrowUp");
    await b.key("Enter");
    await b.sleep(300);
    check("Add Project: the project is added, focused and announced", (await count("#panel-1-body [role=option]")) === 1 && /quill-editor/.test(await text("#stage-bar")) && /quill-editor added/.test(await text(".toast--success")));
    check("first run: next step is offered (Spawn Agent, New Terminal)", (await count("#graph [data-cmd=spawn-agent]")) === 1 && (await count("#graph [data-cmd=new-terminal]")) === 1 && await ev("document.getElementById('graph').contains(document.activeElement)"));
    await closeToasts();
    await b.shot(out + "/p3-12-first-project.png");
    await ev("(Talos.app.run('add-project'), 1)");
    await b.sleep(200);
    await b.key("Enter");
    check("Add Project: the same folder twice is refused", /already a project/.test(await text("#add-error")));
    await b.key("Escape");
    await ev("(Talos.app.run('new-terminal'), 1)");
    await b.sleep(500);
    check("first run: a terminal opens in the new project", (await count("#strip .pane")) === 1 && (await count("#panel-2-body [role=treeitem]")) === 1);
    await fresh("theme=light&platform=macos&state=first-run", true);
    check("first run: the added project survives a reload", (await count("#panel-1-body [role=option]")) === 1);

    /* ------------------------------------------------------ permission denied */
    await fresh("theme=light&platform=macos&state=denied");
    await b.clickOn("[data-act=allow-help]");
    await b.sleep(150);
    check("denied: How to Allow Access lists the steps for this platform", (await count("dialog[open] .steps > li")) === 3 && /Privacy & Security/.test(await text("dialog[open] .steps")));
    await b.key("Escape");
    await set("platform", "windows");
    await b.clickOn("[data-act=allow-help]");
    await b.sleep(150);
    check("denied (Windows): the steps name Windows settings", /File system/.test(await text("dialog[open] .steps")));
    await b.key("Escape");
    await set("platform", "macos");
    await b.clickOn("[data-act=choose-again]");
    await b.sleep(150);
    await b.key("Enter");
    await b.sleep(300);
    check("denied: choosing the folder again restores access", (await ev("Talos.settings.get('state')")) === "success" && (await count("#graph .node[data-node]")) === 5 && /can read helios-web again/.test(await text(".toast--success")));
    await closeToasts();

    /* ------------------------------------------------------- screen states */
    await fresh("theme=light&platform=macos");
    await ev("(Talos.app.run('board'), Talos.app.openPane('s3'), 1)");
    await b.sleep(900);
    const expect = {
      "empty": "/No events yet/.test(document.getElementById('panel-3-body').textContent) && /No plans yet/.test(document.querySelector('[data-board]').textContent) && document.querySelectorAll('.kcard').length === 0",
      "loading": "document.querySelectorAll('#panel-3-body .skeleton, #panel-4-body .skeleton').length >= 8",
      "partial": "/Connecting to 3 more sessions/.test(document.getElementById('panel-2-body').textContent) && !document.querySelector('#panel-3-body .p3__foot').hidden && document.querySelectorAll('#panel-1-body .list__meta[role=img]').length > 0",
      "error": "/read-only until the core reconnects/.test(document.querySelector('[data-board]').textContent) && [...document.querySelectorAll('.approval [data-decide]')].every((n) => n.getAttribute('aria-disabled') === 'true') && !document.querySelector('#panel-3-body .p3__paused').hidden && document.querySelector('[data-new-card]').getAttribute('aria-disabled') === 'true'",
      "offline": "document.querySelectorAll('.approval__note').length >= 1 && /Network lost/.test(document.querySelector('.event').textContent)",
      "denied": "document.querySelectorAll('#strip .pane').length === 0 && /No folder access/.test(document.querySelector('#panel-1-body [data-value=p2]').textContent) && /Talos cannot read this folder|No folder access/.test(document.getElementById('panel-2-body').textContent)",
      "success": "document.querySelectorAll('.kcard').length === 30 && document.querySelectorAll('.approval').length === 7"
    };
    for (const state of Object.keys(expect)) {
      await set("state", state);
      await b.sleep(200);
      check("state " + state + ": screens show the expected content", await ev(expect[state]));
      check("state " + state + ": nothing overflows", await noOverflow("#window") && await noOverflow("#panel-3-body") && await noOverflow("#panel-4-body") && await noOverflow("#panel-1-body") && await noOverflow("#panel-2-body"));
      await b.shot(out + "/p3-state-" + state + ".png");
    }
    await set("state", "error");
    await focus(".kcard");
    await b.key("ArrowRight", { mods: ALT });
    check("state error: board edits are refused with the reason", /read-only until the core reconnects/.test(await status()));
    await focus(".approval");
    await b.key("a");
    check("state error: approvals cannot be decided", (await count(".approval")) === 7);
    await set("state", "success");
    check("no errors across states", b.errors.length === 0, b.errors.join(" | ").replace(/\s*\n\s*/g, " <- "));

    /* ----------------------------------------------- accessibility sweeps */
    const stops = await ev(`(() => {
      const bad = [];
      document.querySelectorAll('#window [role=toolbar], #window [role=listbox], #window [role=radiogroup], #window [role=tree], #window [data-roving]').forEach((c) => {
        if (c.offsetParent === null || c.tabIndex === 0) return;
        const sel = c.matches('[role=tree]') ? '[role=treeitem]' : c.matches('[data-roving]') ? '.approval, .kcard' : 'button, [role=option], [role=radio], select, input, a[href]';
        const items = [...c.querySelectorAll(sel)].filter((n) => n.offsetParent !== null && (c.matches('[role=tree], [data-roving]') || n.closest('[role=toolbar], [role=listbox], [role=radiogroup]') === c));
        if (!items.length) return;
        const n = items.filter((i) => i.tabIndex === 0).length;
        if (n !== 1) bad.push((c.id || c.className) + ':' + n);
      });
      return bad.join(', ');
    })()`);
    check("every roving group has exactly one Tab stop", stops === "", stops);
    const small = await ev(`(() => [...document.querySelectorAll('#window button, #window [role=option], #window [role=treeitem] > .tree__row, #window select, #window input')]
      .filter((n) => n.offsetParent !== null).filter((n) => { const r = (n.closest('label.input-wrap') || n).getBoundingClientRect(); return r.width < 24 || r.height < 24; }).map((n) => (n.getAttribute('aria-label') || n.textContent.trim().slice(0, 24) || n.className) + ' ' + Math.round(n.getBoundingClientRect().width) + 'x' + Math.round(n.getBoundingClientRect().height)).join(' | '))()`);
    check("all targets are at least 24x24", small === "", small);
    const unnamed = await ev(`(() => [...document.querySelectorAll('#window button, #window input, #window select, #window [role=progressbar], #window [role=listbox], #window [role=tree], #window [role=group], #window [role=toolbar], #window [role=radiogroup]')]
      .filter((n) => n.offsetParent !== null && !(n.getAttribute('aria-label') || n.getAttribute('aria-labelledby') || n.textContent.trim() || (n.id && document.querySelector('label[for="' + n.id + '"]')) || n.closest('label'))).map((n) => n.outerHTML.slice(0, 90)).join(' | '))()`);
    check("every control and group has an accessible name", unnamed === "", unnamed);
    const dupIds = await ev("(() => { const seen = {}; const dup = []; document.querySelectorAll('[id]').forEach((n) => { if (seen[n.id]) dup.push(n.id); seen[n.id] = 1; }); return dup.join(', '); })()");
    check("no duplicate ids", dupIds === "", dupIds);

    /* ------------------------------------- themes, density, text, direction */
    for (const [platform, theme] of [["windows", "dark"], ["linux", "high-contrast"]]) {
      await set("platform", platform); await set("theme", theme);
      await b.sleep(200);
      check(platform + " " + theme + ": nothing overflows", await noOverflow("#window") && await noOverflow(".board__cols") && await noOverflow("#panel-4-body"));
      await b.shot(out + "/p3-13-" + platform + "-" + theme + ".png");
    }
    await set("platform", "macos"); await set("theme", "light");
    await set("density", "compact");
    check("compact: Event Bus rows keep their fixed height (virtualization stays exact)", await ev("(() => { const r = [...document.querySelectorAll('.event')]; return r.length > 1 && Math.abs((r[1].getBoundingClientRect().top - r[0].getBoundingClientRect().top) - r[0].getBoundingClientRect().height) < 0.5; })()"));
    await b.shot(out + "/p3-14-compact.png");
    await set("density", "comfortable");
    await set("direction", "rtl");
    await b.sleep(250);
    check("RTL: nothing overflows", await noOverflow("#window") && await noOverflow(".board__cols") && await noOverflow("#panel-3-body"));
    check("RTL: Future Plans is the right-most column", await ev("document.querySelector('.kcol[data-col=future]').getBoundingClientRect().left > document.querySelector('.kcol[data-col=done]').getBoundingClientRect().left"));
    await focus("[data-list=future] .kcard");
    await b.key("ArrowLeft");
    check("RTL: Arrow Left moves toward Building (visually left)", (await ev("document.activeElement.closest('.kcol').getAttribute('data-col')")) === "in_progress");
    await ev("(Talos.app.run('graph-focus'), 1)");
    await b.sleep(300);
    const edgeOk = await ev("(() => { const o = document.querySelector('.graph__dock [aria-current=true]').getBoundingClientRect(); const d = document.querySelector('.graph__edge').getAttribute('d'); const m = /^M([\\d.]+) ([\\d.]+)/.exec(d); const s = document.querySelector('.graph__edges').getBoundingClientRect(); return Math.abs(s.left + +m[1] - (o.left + o.width / 2)) < 2; })()");
    check("RTL: edges still start at the orchestrator", edgeOk);
    await b.shot(out + "/p3-15-rtl-graph.png");
    await ev("(Talos.app.run('graph-focus'), 1)");
    await b.sleep(300);
    await b.shot(out + "/p3-16-rtl.png");
    await set("direction", "pseudo");
    await b.sleep(250);
    check("pseudo (+30%): nothing overflows", await noOverflow("#window") && await noOverflow(".board__cols") && await noOverflow("#panel-3-body") && await noOverflow("#panel-4-body") && await noOverflow(".board__bar"));
    check("pseudo: card titles, commands and project names are not altered", /git|npm|docker|psql|rm|curl|make|terraform|kubectl|pnpm|cargo|go |python|yarn/.test(await text(".approval__cmd")) && (await text("#panel-1-body [data-value=p2] .list__title")) === "helios-web");
    await b.shot(out + "/p3-17-pseudo.png");
    await set("scale", "150");
    await b.size(1180, 780);
    await ev("(document.querySelector('#win-size [data-value=min]').click(), 1)");
    await b.sleep(400);
    check("pseudo + 150% at the minimum window: nothing overflows", await noOverflow("#window") && await noOverflow("#stage") && await noOverflow(".router"));
    check("150% at the minimum window: the board stacks instead of squeezing", (await count(".is-narrow .kcol")) === 4);
    await b.shot(out + "/p3-18-min-150-pseudo.png");
    await ev("(Talos.app.run('settings'), 1)");
    await b.sleep(200);
    check("Settings at 150% in the minimum window fits the viewport", await ev("(() => { const r = document.querySelector('dialog[open]').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; })()"));
    await b.shot(out + "/p3-19-settings-min-150.png");
    await b.key("Escape");
    await set("direction", "ltr"); await set("scale", "100");
    await ev("(document.querySelector('#win-size [data-value=default]').click(), 1)");
    await b.size(1560, 1010);

    /* --------------------------------------------------------- performance */
    await fresh("theme=light&platform=macos");
    const perf = await ev(`(() => {
      const t0 = performance.now();
      for (let i = 0; i < 200; i++) Talos.screens.addEvent('p2', 's2', 'burst ' + i);
      return new Promise((r) => requestAnimationFrame(() => { document.body.offsetHeight; r([performance.now() - t0, document.querySelectorAll('.event').length, document.querySelector('.event').textContent]); }));
    })()`);
    check("200 events in a burst render in under 100ms with a bounded DOM", perf[0] < 100 && perf[1] < 40 && /burst 199/.test(perf[2]), perf[0].toFixed(1) + "ms, " + perf[1] + " rows");
    const big = await ev(`(async () => {
      const more = Talos.mock.largeEvents ? Talos.mock.largeEvents(20000) : [];
      more.forEach((e) => { e.projectId = 'p2'; });
      Array.prototype.unshift.apply(Talos.mock.events, more);
      const t0 = performance.now();
      Talos.screens.p3(document.getElementById('panel-3-body'));
      const l = document.getElementById('p3-list');
      l.scrollTop = l.scrollHeight / 2;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return [performance.now() - t0, document.querySelectorAll('.event').length, +document.querySelector('.event').getAttribute('aria-setsize')];
    })()`);
    check("20,000 events: scroll to the middle stays bounded", big[1] < 40 && big[2] > 20000 && big[0] < 200, big[0].toFixed(1) + "ms, " + big[1] + " rows of " + big[2]);
    check("no errors at the end", b.errors.length === 0, b.errors.join(" | ").replace(/\s*\n\s*/g, " <- "));
  } catch (e) {
    check("script completed", false, e.message);
  } finally {
    await b.close();
  }
  for (const r of results) console.log((r.ok ? "PASS  " : "FAIL  ") + r.name + (r.ok || r.detail == null || r.detail === "" ? "" : "  [" + r.detail + "]"));
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
})();
