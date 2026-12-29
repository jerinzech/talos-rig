// SPDX-License-Identifier: Apache-2.0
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
  const visible = (sel) => ev(`(() => { const n = document.querySelector(${q(sel)}); return !!n && n.offsetParent !== null; })()`);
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

    /* ------------------------------------------------- graph (revision 2) */
    await fresh("theme=light&platform=macos");
    const box = (id) => rect(`#graph [data-node=${id}]`);
    const nodeAttr = (id, a) => ev(`document.querySelector('#graph [data-node=${id}]').getAttribute(${q(a)})`);
    check("graph: one edge per agent (3 agents + 1 sub-agent), none for the terminal", (await count(".graph__edge")) === 4 && (await count(".graph__edge--live")) >= 1);
    check("graph: edges are hidden from assistive technology", (await ev("document.querySelector('.graph__edges').getAttribute('aria-hidden')")) === "true");
    check("graph: a live edge is dashed and animated, so it does not rely on colour", await ev("(() => { const c = getComputedStyle(document.querySelector('.graph__edge--live')); return c.strokeDasharray !== 'none' && c.animationName === 'edge-flow'; })()"));
    check("graph: the sessions are one tree with five items", (await count("#graph [role=tree]")) === 1 && (await count("#graph [role=tree] [role=treeitem]")) === 5 && (await ev("document.querySelector('#graph [role=tree]').getAttribute('aria-label')")) === "Agents and terminals in helios-web");
    check("graph: an item says its level and its place among its siblings", (await nodeAttr("s3", "aria-level")) === "1" && (await nodeAttr("s3", "aria-posinset")) === "3" && (await nodeAttr("s3", "aria-setsize")) === "4" && (await nodeAttr("s4", "aria-level")) === "2" && (await nodeAttr("s4", "aria-setsize")) === "1");
    check("graph: an item is named by name, function, status and driver", (await nodeAttr("s3", "aria-label")) === "refactor agent, Refactor, Waiting for approval, Claude Code", await nodeAttr("s3", "aria-label"));
    check("graph: a sub-agent names its parent, a live node says it is streaming", /^subagent, Refactor, Running, rig local, streaming output, sub-agent of refactor agent$/.test(await nodeAttr("s4", "aria-label")), await nodeAttr("s4", "aria-label"));
    check("graph: the node shows the function and the driver", /Refactor/.test(await text("#graph [data-node=s3] .node__meta")) && /Claude Code/.test(await text("#graph [data-node=s3] .node__meta")));
    const g1 = await box("s1"), g2 = await box("s2"), g3 = await box("s3"), g4 = await box("s4"), g5 = await box("s5");
    const groot = await rect("#graph .graph__dock [aria-current=true]");
    check("graph: agents share one row above the project; the terminal sits at the end of it", Math.abs(g1.top - g2.top) < 1 && Math.abs(g2.top - g3.top) < 1 && Math.abs(g3.top - g5.top) < 1 && g1.bottom < groot.top && g5.left > g3.right, JSON.stringify([g1.top, g2.top, g3.top, g5.top, groot.top]));
    check("graph: a sub-agent sits one level up, centred on its parent", g4.bottom < g3.top && Math.abs(g4.x - g3.x) < 1, JSON.stringify([g4.x, g3.x]));
    check("graph: nodes do not overlap", g1.right < g2.left && g2.right < g3.left);
    check("graph: the tree and the dock are one Tab stop each", (await ev("[...document.querySelectorAll('#graph [role=tree] .node')].filter((n) => n.tabIndex === 0).length")) === 1 && (await ev("[...document.querySelectorAll('.graph__dock > button')].filter((n) => n.tabIndex === 0).length")) === 1);
    check("graph: nodes are placed by the layout, not by hand", (await count("[data-act=reset-layout]")) === 0 && (await ev("Talos.shell.data.nodePos")) === undefined);
    await drag({ x: g1.x, y: g1.y }, { x: g1.x + 90, y: g1.y - 60 });
    const g1b = await box("s1");
    check("graph: dragging a node moves nothing and opens nothing", Math.abs(g1b.x - g1.x) < 1 && Math.abs(g1b.y - g1.y) < 1 && (await count("#strip .pane")) === 0);

    await focus("#graph [data-node=s3]");
    await b.key("ArrowUp");
    check("graph: Arrow Up goes to the sub-agent above", (await active()) === "node:s4", await active());
    await b.key("ArrowDown");
    check("graph: Arrow Down returns to the parent", (await active()) === "node:s3", await active());
    await b.key("ArrowLeft");
    check("graph: Arrow Left goes to the sibling", (await active()) === "node:s2", await active());
    await b.key("ArrowRight"); await b.key("ArrowDown");
    check("graph: Arrow Down from any agent reaches the dock", /^orch:/.test(await active()), await active());
    await b.key("ArrowUp");
    check("graph: Arrow Up returns to the tree", /^node:/.test(await active()), await active());
    await b.key("Home");
    check("graph: Home goes to the first node", (await active()) === "node:s1", await active());
    await b.key("End");
    check("graph: End goes to the last node", (await active()) === "node:s5", await active());
    await b.key("r");
    check("graph: typing the start of a name goes to that node", (await active()) === "node:s3", await active());
    await b.sleep(700);
    await b.key("z");
    check("graph: typing works for terminals too", (await active()) === "node:s5", await active());
    check("graph: the keyboard hint is attached to the tree", (await ev("document.querySelector('#graph [role=tree]').getAttribute('aria-describedby')")) === "graph-hint" && /Arrow keys/.test(await text("#graph-hint")) && /\u21e7\u2318E/.test(await text("#graph-hint")));

    /* Projects at three sizes. Both rails are collapsed so that inactive projects fit. */
    await ev("(Talos.app.run('rail-left'), Talos.app.run('rail-right'), 1)");
    await b.sleep(300);
    const sizes = await ev("JSON.stringify([...document.querySelectorAll('.graph__dock > [data-orch]')].map((n) => [n.getAttribute('data-orch'), n.getAttribute('data-state'), Math.round(n.getBoundingClientRect().width), getComputedStyle(n).borderTopStyle, n.getAttribute('aria-current')]))");
    const dock = JSON.parse(sizes);
    const by = (st) => dock.filter((d) => d[1] === st);
    check("dock: one project in focus, with passive and inactive ones beside it", by("focus").length === 1 && by("passive").length === 4 && by("inactive").length >= 1, sizes);
    check("dock: three sizes: focus 240, passive 176, inactive 120", by("focus")[0][2] === 240 && by("passive").every((d) => d[2] === 176) && by("inactive").every((d) => d[2] === 120), sizes);
    check("dock: size is not the only signal (current, counts, dashed outline)", by("focus")[0][4] === "true" && by("passive").every((d) => d[4] === null && d[3] === "solid") && by("inactive").every((d) => d[3] === "dashed") &&
      (await count(".graph__dock .node--passive .signals")) === 4 && (await count(".graph__dock .node--inactive .signals")) === 0 && /in focus/.test(await text(".graph__dock .node--focus .node__meta")));
    check("dock: projects keep the order of Panel 1", dock.map((d) => +d[0].slice(1)).every((n, i, a) => !i || n > a[i - 1]), sizes);
    check("dock: a project node says its state", /^helios-web, project, in focus\. /.test(await ev("document.querySelector('.graph__dock .node--focus').getAttribute('aria-label')")) && /project, running in background\. /.test(await ev("document.querySelector('.graph__dock .node--passive').getAttribute('aria-label')")) && /project, inactive\. /.test(await ev("document.querySelector('.graph__dock .node--inactive').getAttribute('aria-label')")));
    check("dock: the rest is behind a button", /more projects/.test(await text(".graph__dock [data-more-projects]")) && (await ev("document.querySelectorAll('.graph__dock > [data-orch]').length + parseInt(document.querySelector('[data-more-projects]').textContent, 10)")) === 24);
    const over = () => ev("(() => { const g = (s) => document.querySelector(s).getBoundingClientRect(); const o = g('#graph .graph__dock [aria-current=true]'), t = g('#graph .gtree'), c = g('#graph .graph__canvas'); const off = o.left + o.width / 2 - (t.left + t.width / 2); return Math.abs(off) < 2 || (off < 0 && Math.abs(t.left - c.left - 12) < 2) || (off > 0 && Math.abs(c.right - 12 - t.right) < 2); })()");
    check("graph: the tree sits over the project in focus, as far as the canvas allows", await over());
    await ev("(Talos.app.focusProject('p9'), 1)");
    await b.sleep(400);
    const rootX = (await rect("#graph .graph__dock [aria-current=true]")).x;
    const treeX = await ev("(() => { const r = document.querySelector('#graph .gtree').getBoundingClientRect(); return r.left + r.width / 2; })()");
    check("graph: with room on both sides, the tree is centred over it", Math.abs(rootX - treeX) < 2, JSON.stringify([rootX, treeX]));
    await ev("(Talos.app.focusProject('p2'), 1)");
    await b.sleep(400);
    await b.clickOn(".graph__dock .node--passive");
    await b.sleep(400);
    check("dock: choosing a project brings it into focus and keeps the keyboard on it", (await ev("Talos.app.layout.focusedProjectId")) === "p3" && (await active()) === "orch:p3" && (await ev("document.querySelector('.graph__dock [data-orch=p2]').getAttribute('data-state')")) === "passive" && (await ev("document.querySelector('.graph__dock [data-orch=p3]').getAttribute('data-state')")) === "focus");
    await ev("(Talos.app.focusProject('p2'), Talos.app.run('rail-left'), Talos.app.run('rail-right'), 1)");
    await b.sleep(400);

    /* The outline beside the panes. */
    await focus("#graph [data-node=s3]");
    await b.key("Enter");
    await b.sleep(500);
    check("graph: Enter opens the pane; the node is selected, current and numbered", (await count("#strip .pane")) === 1 && (await nodeAttr("s3", "aria-selected")) === "true" && (await nodeAttr("s3", "aria-current")) === "true" && (await text("#graph [data-node=s3] .node__tag")) === "1" && /open in pane 1$/.test(await nodeAttr("s3", "aria-label")));
    const o1 = await box("s1"), o2 = await box("s2"), o3 = await box("s3"), o4 = await box("s4");
    const oroot = await rect("#graph .graph__foot .node");
    check("outline: one column that grows upward from the project", await ev("document.getElementById('graph').classList.contains('graph--slim')") && o1.bottom < oroot.top && o2.bottom < o1.top && o3.bottom < o2.top && o4.bottom < o3.top, JSON.stringify([o4.top, o3.top, o2.top, o1.top, oroot.top]));
    check("outline: each level is indented by 20", Math.abs(o1.left - oroot.left - 20) < 1 && Math.abs(o4.left - o3.left - 20) < 1 && Math.abs(o1.left - o3.left) < 1, JSON.stringify([oroot.left, o1.left, o4.left]));
    check("outline: a rail and a tick join each agent to its parent; the terminal has none", await ev("(() => { const tick = (id) => getComputedStyle(document.querySelector('#graph [data-node=' + id + ']').parentNode, '::before').content; return tick('s1') !== 'none' && tick('s4') !== 'none' && tick('s5') === 'none' && getComputedStyle(document.querySelector('#graph [data-node=s2]').closest('.branch'), '::after').content !== 'none'; })()"));
    check("outline: a live agent's tick is dashed", await ev("getComputedStyle(document.querySelector('#graph [data-node=s2]').parentNode, '::before').borderTopStyle") === "dashed");
    check("outline: nothing overflows the column", await noOverflow(".graph__spine"));
    await focus("#graph [data-node=s1]");
    await b.key("ArrowDown");
    check("outline: Arrow Down reaches the project node", (await active()) === "orch:p2", await active());
    await b.key("ArrowUp"); await b.key("ArrowUp");
    check("outline: Arrow Up walks up the column", (await active()) === "node:s2", await active());

    /* Show Activity: one level in. */
    check("activity: every agent has the pointer shortcut, the terminal has none", (await count("#graph [data-act=node-activity]")) === 4 && (await ev("[...document.querySelectorAll('#graph [data-act=node-activity]')].every((n) => n.tabIndex === -1 && n.getAttribute('aria-hidden') === 'true' && n.getBoundingClientRect().width >= 24 && n.getBoundingClientRect().height >= 24)")));
    await b.clickOn("#graph [data-act=node-activity][data-id=s3]");
    await b.sleep(400);
    check("activity: the column moves to the agent, with its pane beside it", (await ev("Talos.app.layout.graphZoom")) === "s3" && await ev("document.getElementById('graph').classList.contains('graph--agent')") && (await count("#strip .pane[data-pane=s3]")) === 1 && await visible("#strip .pane[data-pane=s3]"));
    check("activity: focus goes to the list and the change is announced", (await active()) === "g:activity" && /Showing activity of refactor agent\. 19 actions\./.test(await status()), await status());
    check("activity: the stage bar button is pressed", (await ev("document.querySelector('#stage-bar [data-cmd=activity]').getAttribute('aria-pressed')")) === "true");
    check("activity: the agent is shown with its sub-agent below it", (await count("#graph [role=tree] [role=treeitem]")) === 2 && (await ev("document.querySelector('#graph [role=tree]').getAttribute('aria-label')")) === "refactor agent and its sub-agents" && (await box("s4")).top > (await box("s3")).bottom && await ev("document.querySelector('#graph [data-node=s3]').classList.contains('node--lead')"));
    check("activity: the list is a named listbox, newest first", (await ev("document.getElementById('activity-list').getAttribute('role')")) === "listbox" && (await ev("document.getElementById('activity-list').getAttribute('aria-label')")) === "Activity of refactor agent, newest first" && (await count("#activity-list .event")) === 19);
    check("activity: the newest action is the approval the agent is waiting for", /Asked for approval/.test(await text("#activity-list .event")) && (await text("#activity-list .event .event__msg")) === (await ev("Talos.mock.approvals.find((a) => a.agentId === 's3' && a.status === 'pending').command")));
    check("activity: a row says what, the detail, the result and when", /^Asked for approval: git push origin feat\/pane-strip\. Waiting for approval\. /.test(await ev("document.querySelector('#activity-list .event').getAttribute('aria-label')")));
    await b.key("ArrowDown");
    check("activity: Arrow Down moves the active row", (await ev("document.getElementById('activity-list').getAttribute('aria-activedescendant')")) === "act-s3-a18" && (await ev("document.getElementById('act-s3-a18').getAttribute('aria-selected')")) === "true");
    await b.key("Enter");
    await b.sleep(200);
    check("activity: Enter shows that moment in the pane and keeps focus in the list", (await count("#strip .pane[data-pane=s3] [data-jumped]")) === 1 && /Output from/.test(await text("#strip .pane[data-pane=s3] [data-jumped]")) && (await active()) === "g:activity" && /Showing refactor agent at/.test(await status()));
    await b.clickOn("#strip .pane[data-pane=s3] [data-pane-act=live]");
    await b.sleep(200);
    check("activity: Back to Live returns the pane to live output and to the terminal", (await count("#strip [data-jumped]")) === 0 && (await active()) === "term:s3");
    await focus("#activity-list");
    const actRow = await rect("#activity-list .event:nth-child(3)");
    await b.click(actRow.x, actRow.y, { button: "right" });
    check("activity: the row menu offers Show in Pane and Copy Detail", await ev("['Show in Pane', 'Copy Detail'].every((l) => [...document.querySelectorAll('.menu [role=menuitem]')].some((n) => n.textContent.includes(l)))"));
    await b.key("Escape");
    await focus("#activity-list");
    await b.key("Escape");
    await b.sleep(300);
    check("activity: Escape returns to the project tree and to the same node", (await ev("Talos.app.layout.graphZoom")) === null && !(await ev("document.getElementById('graph').classList.contains('graph--agent')")) && (await active()) === "node:s3" && /Showing helios-web\./.test(await status()));
    await focus("#strip .pane[data-pane=s3] .pane__term");
    await b.key("e", { mods: META | SHIFT });
    await b.sleep(300);
    check("activity: Shift+Cmd+E from the terminal shows that agent's activity", (await ev("Talos.app.layout.graphZoom")) === "s3");
    await b.key("e", { mods: META | SHIFT });
    await b.sleep(300);
    check("activity: the same shortcut goes back", (await ev("Talos.app.layout.graphZoom")) === null);
    const nm = await box("s2");
    await b.click(nm.x - 40, nm.y, { button: "right" });
    check("activity: the node menu has Show Activity", await ev("[...document.querySelectorAll('.menu [role=menuitemcheckbox], .menu [role=menuitem]')].some((n) => n.textContent.includes('Show Activity'))"));
    await b.key("Escape");
    const tm = await box("s5");
    await b.click(tm.x, tm.y, { button: "right" });
    check("activity: a terminal's menu does not", !(await ev("[...document.querySelectorAll('.menu [role=menuitemcheckbox], .menu [role=menuitem]')].some((n) => n.textContent.includes('Show Activity'))")));
    await b.key("Escape");

    await ev("(Talos.shell.showActivity('s2'), 1)");
    await b.sleep(400);
    check("activity: 480 actions are virtualized", (await ev("document.querySelector('#activity-list .event').getAttribute('aria-setsize')")) === "480" && (await count("#activity-list .event")) < 60, String(await count("#activity-list .event")));
    await b.key("End");
    check("activity: End reaches the oldest action", (await ev("document.getElementById('activity-list').getAttribute('aria-activedescendant')")) === "act-s2-a1" && (await count("#act-s2-a1")) === 1);
    await ev("(Talos.shell.showActivity('s4'), 1)");
    await b.sleep(400);
    check("activity: a CLI that reports nothing says so, and focus is on Back", /does not report its actions/.test(await text("#activity")) && (await count("#activity-list")) === 0 && (await active()) === "g:back");
    check("activity: a sub-agent is shown under its parent", (await count("#graph [role=tree] [role=treeitem]")) === 2 && await ev("document.querySelector('#graph [data-node=s4]').classList.contains('node--lead')"));
    await set("state", "partial");
    await ev("(Talos.shell.showActivity('s2'), 1)");
    await b.sleep(300);
    check("activity (partial): the latest 12 and a note that older ones are loading", (await count("#activity-list .event")) === 12 && /Older actions are loading/.test(await text("#activity")));
    await set("state", "error");
    check("activity (error): the list stays and says it is paused", (await count("#activity-list .event")) > 0 && /Paused\. New actions arrive when the core reconnects/.test(await text("#activity")));
    await set("state", "success");
    await fresh("theme=light&platform=macos", true);
    check("activity: the level survives a reload", (await ev("Talos.app.layout.graphZoom")) === "s2" && await ev("document.getElementById('graph').classList.contains('graph--agent')"));
    await ev("(Talos.shell.detachPane('s2', true), 1)");
    await b.sleep(300);
    check("activity: detaching the agent's pane returns to the project tree", !(await ev("document.getElementById('graph').classList.contains('graph--agent')")) && (await count("#activity")) === 0 && (await ev("Talos.app.layout.graphZoom")) === null);
    await ev("(Talos.shell.showActivity('s3'), 1)");
    await b.sleep(400);
    await ev("(Talos.app.focusProject('p3'), 1)");
    await b.sleep(300);
    await ev("(Talos.app.focusProject('p2'), 1)");
    await b.sleep(300);
    check("activity: it ends when another project comes into focus", (await ev("Talos.app.layout.graphZoom")) === null && !(await ev("document.getElementById('graph').classList.contains('graph--agent')")));
    await focus("#strip .pane[data-pane=s3] .pane__term");
    await ev("(Talos.app.run('new-terminal'), 1)");
    await b.sleep(600);
    const sbOff = await ev("document.querySelector('#stage-bar [data-cmd=activity]').getAttribute('aria-disabled')");
    await ev("(Talos.shell.focusPane('s3'), 1)");
    await b.sleep(200);
    check("activity: the stage bar button follows the focused pane (off for a terminal, on for an agent)", sbOff === "true" && (await ev("document.querySelector('#stage-bar [data-cmd=activity]').getAttribute('aria-disabled')")) === null, String(sbOff));
    await ev("(() => { const s = Talos.shell.addSession({ kind: 'harness', name: 'fresh agent', driver: 'claude-code', status: 'idle' }); Talos.shell.applyLayout(); Talos.shell.showActivity(s.id); window.__freshId = s.id; return 1; })()");
    const freshId = await ev("window.__freshId");
    await b.sleep(500);
    check("activity: a new agent has an empty list that says so", /No activity yet/.test(await text("#activity")) && (await nodeAttr(freshId, "aria-label")).indexOf("fresh agent, Executor, Idle, Claude Code") === 0);

    /* Motion, direction of growth, right-to-left. */
    await fresh("theme=light&platform=macos");
    await b.clickOn("#graph [data-node=s3]");
    await b.sleep(500);
    await ev("(Talos.shell.showActivity('s3'), 1)");
    check("motion: changing level plays a short entrance", await ev("document.getElementById('graph').classList.contains('is-entering')") && (await ev("getComputedStyle(document.querySelector('#graph > *')).animationName")) === "graph-in");
    await b.sleep(400);
    check("motion: the entrance ends", !(await ev("document.getElementById('graph').classList.contains('is-entering')")));
    await set("motion", "reduced");
    await ev("(Talos.shell.hideActivity(), 1)");
    check("motion (reduced): no glide, and the entrance and the live edge are over at once", (await ev("document.getAnimations().filter((a) => a.playState === 'running' && !(a.animationName)).length")) === 0 && (await ev("parseFloat(getComputedStyle(document.querySelector('#graph > *')).animationDuration)")) < 0.001);
    await set("motion", "full");
    await ev("(Talos.shell.detachPane('s3', true), 1)");
    await b.sleep(400);
    await set("tree", "down");
    await b.sleep(400);
    const d3 = await box("s3"), d4 = await box("s4");
    const droot = await rect("#graph .graph__dock [aria-current=true]");
    check("tree grows down: the project is on top, sub-agents below their parent, edges follow", droot.bottom < d3.top && d3.bottom < d4.top && Math.abs(d3.x - d4.x) < 1 && (await count(".graph__edge")) === 4 &&
      await ev("(() => { const m = /^M([\\d.]+) ([\\d.]+)/.exec(document.querySelector('.graph__edge').getAttribute('d')); const s = document.querySelector('.graph__edges').getBoundingClientRect(); const o = document.querySelector('.graph__dock [aria-current=true]').getBoundingClientRect(); return Math.abs(s.top + +m[2] - o.bottom) < 2 && Math.abs(s.left + +m[1] - (o.left + o.width / 2)) < 2; })()"));
    check("tree grows down: the dock comes first in reading order", await ev("!!(document.querySelector('#graph .graph__dock').compareDocumentPosition(document.querySelector('#graph .gtree')) & Node.DOCUMENT_POSITION_FOLLOWING)"));
    await focus("#graph [data-node=s3]");
    await b.key("ArrowDown");
    check("tree grows down: Arrow Down goes to the sub-agent below", (await active()) === "node:s4", await active());
    await b.shot(out + "/p3-03b-graph-down.png");
    await set("tree", "up");

    await fresh("theme=light&platform=macos");
    check("scope card: Project scope shows this project's counts", (await ev("[...document.querySelectorAll('.scope__num')].map((n) => n.textContent.trim()).join(',')")) === "1,2,9");
    await b.clickOn("#scope-mode [data-value=workspace]");
    check("scope card: Workspace scope counts the projects of this project's workspace", (await ev("[...document.querySelectorAll('.scope__num')].map((n) => n.textContent.trim()).join(',')")) === "7,5,17" && (await ev("document.querySelector('.scope__counts').getAttribute('aria-label')")) === "Counts for scope: Workspace: Platform" && (await active()) === "scope:workspace");
    await b.clickOn("#scope-mode [data-value=all]");
    check("scope card: All scope shows every project and the status bar follows", (await ev("[...document.querySelectorAll('.scope__num')].map((n) => n.textContent.trim()).join(',')")) === "7,11,34" && (await ev("Talos.app.layout.scopeMode")) === "all" && (await active()) === "scope:all" && /ALL/i.test(await text("#statusbar .caps")));
    check("scope card: three levels, and Org is gone", (await ev("[...document.querySelectorAll('#scope-mode [role=radio]')].map((n) => n.textContent).join(',')")) === "All,Workspace,Project");
    await ev("(() => { const k = 'talos.prototype.session.v1'; const l = JSON.parse(localStorage.getItem(k)); l.scopeMode = 'org'; localStorage.setItem(k, JSON.stringify(l)); return 1; })()");
    await fresh("theme=light&platform=macos", true);
    check("scope card: a layout saved with Org opens as Workspace", (await ev("Talos.app.layout.scopeMode")) === "workspace" && (await ev("document.querySelector('#scope-mode [aria-checked=true]').getAttribute('data-value')")) === "workspace");
    await b.clickOn("#scope-mode [data-value=all]");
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
