// SPDX-License-Identifier: Apache-2.0
/* Phase 2 QA: loads index.html (the app shell) in headless Chrome, checks for
   errors, exercises keyboard, layout, undo, persistence and every screen
   state, and captures screenshots into .qa/. Development aid only. */
const path = require("path");
const { launch } = require("./cdp");
const base = "file://" + encodeURI(path.resolve(__dirname, "../prototype/index.html"));
const out = path.resolve(__dirname, "../.qa");
const results = [];
const check = (name, ok, detail) => { results.push({ name, ok: !!ok, detail }); if (process.env.QA_TRACE) console.error((ok ? "ok   " : "FAIL ") + name); };

const ALT = 1, CTRL = 2, META = 4, SHIFT = 8;
const q = (s) => JSON.stringify(s);

(async () => {
  const b = await launch({ width: 1560, height: 1010 });
  const ev = (expr) => b.eval(expr);
  const set = async (k, v) => { await ev(`(Talos.settings.set(${q(k)}, ${q(v)}), 1)`); await b.sleep(120); };
  const count = (sel) => ev(`document.querySelectorAll(${q(sel)}).length`);
  const visible = (sel) => ev(`(() => { const n = document.querySelector(${q(sel)}); return !!n && n.offsetParent !== null; })()`);
  const fresh = async (query) => {
    await b.goto(base + "?" + query);
    await ev("localStorage.clear()");
    await b.goto(base + "?" + query);
    await b.sleep(150);
  };
  const noOverflow = (sel) => ev(`(() => { const n = document.querySelector(${q(sel)}); return n.scrollWidth <= n.clientWidth + 1; })()`);

  try {
    await b.size(1560, 1010);

    /* ---------------------------------------------------------------- load */
    await fresh("theme=light&platform=macos");
    check("macOS: no errors on load", b.errors.length === 0, b.errors.join(" | "));
    check("icons hydrated", (await count("i[data-icon]")) === 0);
    const missing = await ev("(document.body.innerText.match(/\\b(app|cmd|menu|status|action|test)\\.[a-z][\\w-]*(\\.[\\w-]+)*\\b/g) || []).filter((m) => !/\\.(ts|js|css|html|md)$/.test(m)).join(', ')");
    check("no missing string keys shown", missing === "", missing);
    check("landmarks: header, 2 asides, main, footer", await ev("!!document.querySelector('header.titlebar') && document.querySelectorAll('aside.rail').length === 2 && !!document.querySelector('main.stage') && !!document.querySelector('footer.statusbar')"));
    check("four panels, all expanded", (await count(".panel[data-panel]")) === 4 && (await count(".panel.is-collapsed")) === 0);
    const win = await ev("(() => { const r = document.getElementById('window').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })()");
    check("default window is 1440x900", win[0] === 1440 && win[1] === 900, win.join("x"));
    check("Panel 1 lists 24 projects", (await count("#panel-1-body [role=option]")) === 24);
    check("Panel 2 lists 5 sessions", (await count("#panel-2-body [role=treeitem]")) === 5);
    check("graph shows 5 nodes and a dock", (await count("#graph .node[data-node]")) === 5 && (await count("#graph .graph__dock .node")) >= 2);
    check("Panel 4 badge shows pending approvals", (await ev("document.getElementById('panel-4-count').textContent")) === "7");
    await b.shot(out + "/p2-01-macos-light.png");

    /* ------------------------------------------------- platform title bars */
    check("macOS: 3 window controls at the leading edge", (await count(".titlebar .winctl")) === 3 && await ev("document.querySelector('.titlebar').firstElementChild.classList.contains('titlebar__controls')"));
    check("macOS: system menu bar has 8 menus", (await count("#menubar-system [role=menuitem]")) === 8);
    check("macOS: window controls are 24px targets", await ev("[...document.querySelectorAll('.titlebar .winctl')].every((n) => n.getBoundingClientRect().width >= 24 && n.getBoundingClientRect().height >= 24)"));
    check("macOS title bar height 40", (await ev("Math.round(document.querySelector('.titlebar').getBoundingClientRect().height)")) === 40);

    await set("platform", "windows");
    check("Windows: menu bar in the title bar with 7 menus", (await count("#titlebar [role=menubar] [role=menuitem]")) === 7 && (await count("#menubar-system [role=menuitem]")) === 0);
    check("Windows: 3 caption buttons at the trailing edge", (await count(".titlebar .winctl--caption")) === 3 && await ev("document.querySelector('.titlebar').lastElementChild.classList.contains('titlebar__controls')"));
    check("Windows title bar height 48", (await ev("Math.round(document.querySelector('.titlebar').getBoundingClientRect().height)")) === 48);
    check("Windows: palette shortcut label is Ctrl+Shift+K", (await ev("document.querySelector('.titlebar__search .kbd').textContent")) === "Ctrl+Shift+K");
    await set("theme", "dark");
    await b.shot(out + "/p2-02-windows-dark.png");

    await set("platform", "linux");
    check("Linux: no menu bar, a primary menu, one close button", (await count("[role=menubar] [role=menuitem]")) === 0 && (await count("#primary-menu")) === 1 && (await count(".titlebar .winctl")) === 1);
    await b.clickOn("#primary-menu");
    check("Linux: primary menu opens with 4 items", (await count(".menu [role=menuitem]")) === 4, await count(".menu [role=menuitem]"));
    await b.key("Escape");
    check("Linux: Esc returns focus to the primary menu button", await ev("document.activeElement.id === 'primary-menu'"));
    await set("theme", "high-contrast");
    await b.shot(out + "/p2-03-linux-hc.png");
    check("no errors after platform and theme switches", b.errors.length === 0, b.errors.join(" | "));

    /* ----------------------------------------------- window sizes and rails */
    await fresh("theme=light&platform=macos");
    await b.clickOn("#win-size [data-value=min]");
    await b.sleep(200);
    const minWin = await ev("(() => { const r = document.getElementById('window').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })()");
    check("min window is 1120x700", minWin[0] === 1120 && minWin[1] === 700, minWin.join("x"));
    check("min window: both rails collapse to 40px bars", await ev("[...document.querySelectorAll('.rail')].every((r) => r.classList.contains('is-collapsed') && Math.round(r.getBoundingClientRect().width) === 40)"));
    check("collapsed right rail keeps the pending badge", await visible("#rail-right-bar .rail__badge"));
    check("min window: nothing overflows the window", await noOverflow("#window") && await noOverflow("#titlebar") && await noOverflow("#statusbar"));
    await b.shot(out + "/p2-04-min.png");
    await b.clickOn("#rail-left-bar [data-reveal=p2]");
    check("rail bar icon expands the rail and focuses the panel", await ev("!document.getElementById('rail-left').classList.contains('is-collapsed') && document.getElementById('panel-2').contains(document.activeElement)"));
    check("stage keeps at least 480px", (await ev("document.getElementById('stage').getBoundingClientRect().width")) >= 480);
    await b.clickOn("#win-size [data-value=default]");
    await b.sleep(200);
    check("default window: both rails expanded again", (await count(".rail.is-collapsed")) === 0);
    await b.clickOn("#win-size [data-value=maximized]");
    await b.sleep(200);
    check("maximized fills the desktop area", await ev("(() => { const w = document.getElementById('window').getBoundingClientRect(); const a = document.getElementById('desktop-area').getBoundingClientRect(); return Math.abs(w.width - a.width) < 2 && Math.abs(w.height - a.height) < 2; })()"));
    await b.size(1300, 900);
    check("1300px wide: only the right rail auto-collapses", await ev("document.getElementById('rail-right').classList.contains('is-collapsed') && !document.getElementById('rail-left').classList.contains('is-collapsed')"));
    await b.size(1560, 1010);
    await b.clickOn("#win-size [data-value=default]");
    await b.sleep(200);

    /* --------------------------------------------- collapse, undo, shortcuts */
    await ev("document.getElementById('stage').focus()");
    await b.key("0", { mods: META, code: "Digit0" });
    check("Cmd+0 collapses the left rail", await ev("document.getElementById('rail-left').classList.contains('is-collapsed')"));
    await b.key("z", { mods: META });
    check("Cmd+Z restores the left rail", !(await ev("document.getElementById('rail-left').classList.contains('is-collapsed')")));
    await b.key("z", { mods: META | SHIFT });
    check("Shift+Cmd+Z collapses it again (redo)", await ev("document.getElementById('rail-left').classList.contains('is-collapsed')"));
    await b.key("z", { mods: META });
    await b.clickOn("#panel-3 .panel__toggle");
    check("panel header click collapses Panel 3; Panel 4 fills the rail", await ev("document.getElementById('panel-3').classList.contains('is-collapsed') && document.getElementById('panel-4').getBoundingClientRect().height > 600"));
    await b.key("4", { mods: META | CTRL, code: "Digit4" });
    check("Ctrl+Cmd+4 collapses Panel 4; its badge stays visible", await ev("document.getElementById('panel-4').classList.contains('is-collapsed')") && await visible("#panel-4-count"));
    const t0 = await ev("(() => { const t = performance.now(); Talos.app.run('panel-1'); document.body.offsetHeight; const d = performance.now() - t; Talos.app.run('panel-1'); return d; })()");
    check("panel collapse runs in under 100ms", t0 < 100, t0.toFixed(1) + "ms");
    await b.key("z", { mods: META }); await b.key("z", { mods: META }); await b.key("z", { mods: META }); await b.key("z", { mods: META });
    check("undo restores all panels", (await count(".panel.is-collapsed")) === 0);

    /* ----------------------------------------------------------------- panes */
    await b.clickOn("#panel-2-body [data-value=s3] > .tree__row");
    await b.sleep(500);
    check("clicking a session opens a pane and slims the graph", (await count("#strip .pane")) === 1 && await ev("document.getElementById('graph').classList.contains('graph--slim')"));
    check("focus moves into the pane's terminal", await ev("document.activeElement.classList.contains('pane__term')"));
    const g1 = await ev("document.querySelector('#strip [data-geom]').textContent");
    check("pane shows live cols x rows", /^\d+\u00d7\d+$/.test(g1), g1);
    check("status bar shows the focused pane's PTY and size", await ev("/pts\\/03 \u00b7 \\d+\u00d7\\d+/.test(document.getElementById('statusbar').textContent)"));
    check("default terminal pane width is 392", (await ev("Math.round(document.querySelector('#strip .pane').getBoundingClientRect().width)")) === 392);
    await b.clickOn("#graph [data-node=s5]");
    await b.sleep(500);
    check("clicking a graph node opens a second pane", (await count("#strip .pane")) === 2);
    check("open nodes are selected and numbered", await ev("document.querySelector('#graph [data-node=s5]').getAttribute('aria-selected') === 'true' && !!document.querySelector('#graph [data-node=s5] .node__tag')"));
    await b.key("1", { mods: META, code: "Digit1" });
    check("Cmd+1 focuses pane 1", await ev("document.activeElement.closest('.pane').getAttribute('data-pane') === 's3'"));
    await b.key("2", { mods: CTRL, code: "Digit2" });
    check("Ctrl+2 (browser alias) focuses pane 2", await ev("document.activeElement.closest('.pane').getAttribute('data-pane') === 's5'"));
    await b.shot(out + "/p2-05-panes.png");

    await ev("document.querySelector('#strip .splitter').focus()");
    await b.key("ArrowRight");
    const w1 = await ev("Math.round(document.querySelector('#strip .pane').getBoundingClientRect().width)");
    check("pane splitter: Arrow Right widens the pane by 16px", w1 === 408, w1);
    const g2 = await ev("document.querySelector('#strip [data-geom]').textContent");
    check("cols x rows follows the resize", g2 !== g1, g1 + " -> " + g2);
    check("pane width is saved in the layout", (await ev("Talos.app.layout.paneWidths.s3")) === 408);

    await ev("document.querySelector('#strip .pane[data-pane=s5] .pane__term').focus()");
    await b.key("w", { mods: ALT });
    check("Alt+W detaches the focused pane and shows an Undo toast", (await count("#strip .pane")) === 1 && (await count(".toast [data-toast-action]")) === 1);
    check("focus moves to the remaining pane", await ev("document.activeElement.closest('.pane')?.getAttribute('data-pane') === 's3'"));
    await b.key("z", { mods: META });
    check("Cmd+Z brings the detached pane back", (await count("#strip .pane")) === 2);
    await ev("(Talos.app.run('move-left'), 1)");
    check("Move Pane Left reorders the strip", (await ev("Talos.app.layout.openPaneIds.join()")) === "s5,s3");
    await b.key("z", { mods: META });
    check("undo restores the pane order", (await ev("Talos.app.layout.openPaneIds.join()")) === "s3,s5");

    await b.key("g", { mods: META | SHIFT });
    check("Shift+Cmd+G shows the full graph and hides the strip", !(await visible("#strip")) && !(await ev("document.getElementById('graph').classList.contains('graph--slim')")));
    await b.key("g", { mods: META | SHIFT });
    check("Shift+Cmd+G again brings the panes back", await visible("#strip"), await ev("JSON.stringify([Talos.app.layout.graphFocus, document.getElementById('strip').hidden, document.activeElement.outerHTML.slice(0,80), document.getElementById('status-msg').textContent])"));

    /* ----------------------------------------------------------- persistence */
    await b.goto(base + "?theme=light&platform=macos");
    await b.sleep(300);
    check("reload restores open panes and pane width", (await count("#strip .pane")) === 2 && (await ev("Math.round(document.querySelector('#strip .pane').getBoundingClientRect().width)")) === 408);
    check("reload reports the restored layout", await ev("/restored/i.test(document.getElementById('status-msg').textContent)"));

    /* ----------------------------------------------- palette, menus, context */
    await b.key("k", { mods: META });
    check("Cmd+K opens the palette", await ev("!!document.querySelector('dialog.palette[open]')"));
    await b.type("kiln");
    await b.key("Enter");
    await b.sleep(200);
    check("palette switches project", (await ev("Talos.app.layout.focusedProjectId")) === "p3" && await ev("/kiln-infra/.test(document.getElementById('titlebar').textContent)"));
    await ev("(Talos.app.focusProject('p2'), 1)");

    await ev("document.querySelector('#menubar-system [role=menuitem]:nth-child(2)').focus()");
    await b.key("ArrowDown");
    check("menu bar: Arrow Down opens File", (await count(".menu [role=menuitem]")) >= 5);
    await b.key("ArrowRight");
    check("menu bar: Arrow Right moves to Edit", await ev("[...document.querySelectorAll('.menu .menu__label')].some((n) => n.textContent === 'Undo')"));
    await b.key("Escape");
    check("menu bar: Esc closes the menu", (await count(".menu")) === 0);

    const row = await b.center("#panel-1-body [data-value=p4]");
    await b.click(row.x, row.y, { button: "right", buttons: 2 });
    check("right-click on a project row opens its context menu", (await count(".menu [role=menuitem]")) === 3, await count(".menu [role=menuitem]"));
    await b.key("Escape");
    await ev("document.querySelector('#strip .pane__header button').focus()");
    await b.key("Enter", { mods: CTRL });
    check("Ctrl+Return opens the pane header context menu", (await count(".menu [role=menuitem]")) >= 5);
    await b.key("Escape");

    /* ------------------------------------------------------------- dialogs */
    await b.key("n", { mods: ALT });
    check("Alt+N opens the Spawn agent dialog with focus in Name", await ev("!!document.querySelector('dialog.dialog[open]') && document.activeElement.id === 'spawn-name'"));
    await b.key("Enter");
    check("empty name: dialog stays open and shows the error", await ev("!!document.querySelector('dialog.dialog[open]') && !document.getElementById('spawn-name-err').hidden && document.getElementById('spawn-name').getAttribute('aria-invalid') === 'true'"));
    await b.type("fail");
    await b.key("Enter");
    await b.sleep(250);
    check("optimistic: the new agent appears at once as Starting", (await count("#panel-2-body [role=treeitem]")) === 6 && (await count("#strip .pane")) === 3);
    await b.shot(out + "/p2-06-spawn-optimistic.png");
    await b.sleep(1400);
    check("failed start rolls back and reports it", (await count("#panel-2-body [role=treeitem]")) === 5 && (await count("#strip .pane")) === 2 && (await count(".toast--danger")) === 1);
    await ev("document.querySelectorAll('.toast [data-toast-close]').forEach((n) => n.click())");
    await ev("(Talos.app.run('spawn-agent'), 1)");
    await b.type("review agent");
    await b.key("Enter");
    await b.sleep(1700);
    check("successful spawn: agent becomes idle with its pane open", (await count("#panel-2-body [role=treeitem]")) === 6 && (await count("#strip .pane")) === 3 && (await count(".toast--success")) >= 1);

    await ev("(Talos.app.run('end-session'), 1)");
    await b.sleep(150);
    check("End Session asks first and focuses Cancel", await ev("!!document.querySelector('dialog.dialog--danger[open]') && document.activeElement.value === 'cancel'"));
    await b.key("Escape");
    check("Esc cancels End Session", (await count("#panel-2-body [role=treeitem]")) === 6);
    await ev("(Talos.app.run('end-session'), 1)");
    await b.sleep(150);
    await ev("document.querySelector('dialog[open] button[value=confirm]').click()");
    await b.sleep(200);
    check("confirming ends the session and closes its pane", (await count("#panel-2-body [role=treeitem]")) === 5 && (await count("#strip .pane")) === 2);
    await b.key("/", { mods: META, code: "Slash" });
    check("Cmd+/ opens the keyboard shortcuts sheet", (await count("dialog[open] table tbody tr")) > 20, await count("dialog[open] table tbody tr"));
    await b.sleep(400);
    await b.shot(out + "/p2-07-shortcuts.png");
    await b.key("Escape");
    await ev("(Talos.app.run('settings'), 1)");
    await b.sleep(100);
    await b.clickOn("dialog[open] [data-setting=density] [data-value=compact]");
    check("Settings: density applies at once", (await ev("document.documentElement.getAttribute('data-density')")) === "compact");
    await b.clickOn("dialog[open] [data-setting=density] [data-value=comfortable]");
    await b.key("Escape");

    /* ------------------------------------------------------- focus movement */
    await ev("document.getElementById('router-input').focus()");
    const seen = [];
    for (let i = 0; i < 12; i++) {
      await b.key("F6", { code: "F6", wait: 30 });
      seen.push(await ev("(() => { const a = document.activeElement; const c = a.closest('.panel, .graph, .pane, .router, .rail__bar'); return c ? (c.id || c.className.split(' ')[0]) : a.tagName; })()"));
    }
    const uniq = [...new Set(seen)];
    check("F6 walks every region (4 panels, graph, 2 panes, router)", uniq.length === 8, uniq.join(" > "));
    const stops = await ev(`(() => {
      const bad = [];
      document.querySelectorAll('#window [role=toolbar], #window [role=listbox], #window [role=menubar], #window [role=radiogroup], #window #graph [role=tree], #deskbar [role=menubar], #deskbar [role=radiogroup]').forEach((c) => {
        if (c.offsetParent === null || c.tabIndex === 0) return;   /* a list that is its own Tab stop (aria-activedescendant) */
        const items = [...c.querySelectorAll('button, [role=option], [role=radio], select, input, a[href]')].filter((n) => n.offsetParent !== null && n.getAttribute('aria-hidden') !== 'true' && n.closest('[role=toolbar], [role=listbox], [role=menubar], [role=radiogroup], [role=tree]') === c);
        if (!items.length) return;
        const n = items.filter((i) => i.tabIndex === 0).length;
        if (n !== 1) bad.push((c.id || c.className) + ':' + n);
      });
      return bad.join(', ');
    })()`);
    check("every roving group has exactly one Tab stop", stops === "", stops);
    const orphans = await ev(`(() => [...document.querySelectorAll('#window button, #window input, #window select, #window a[href], #deskbar button, #deskbar a[href]')]
      .filter((n) => n.offsetParent !== null && n.tabIndex < 0 && n.getAttribute('aria-hidden') !== 'true' && !n.closest('[role=toolbar], [role=listbox], [role=menubar], [role=radiogroup], [role=tree], [data-roving]')).map((n) => n.outerHTML.slice(0, 80)).join(' | '))()`);
    check("no visible control is outside the Tab order", orphans === "", orphans);
    /* The Show Activity button on a node is a pointer shortcut hidden from assistive technology; the same command must be reachable by keyboard. */
    const hiddenButtons = await ev("[...document.querySelectorAll('#window button[aria-hidden=true]')].filter((n) => n.offsetParent !== null && !(n.getAttribute('data-act') === 'node-activity' && n.tabIndex === -1)).length");
    check("the only buttons hidden from assistive technology are the nodes' Show Activity shortcuts, and the command has a keyboard control", hiddenButtons === 0 && (await count("#stage-bar [data-cmd=activity]")) === 1 && !!(await ev("Talos.keys.combo('activity')")));
    const small = await ev(`(() => [...document.querySelectorAll('#window button, #window [role=option], #window select, #window input')]
      .filter((n) => n.offsetParent !== null).filter((n) => { const r = (n.closest('label.input-wrap') || n).getBoundingClientRect(); return r.width < 24 || r.height < 24; }).map((n) => (n.getAttribute('aria-label') || n.textContent.trim().slice(0, 24) || n.className) + ' ' + Math.round(n.getBoundingClientRect().width) + 'x' + Math.round(n.getBoundingClientRect().height)).join(' | '))()`);
    check("all targets in the window are at least 24x24", small === "", small);

    /* --------------------------------------------------------- screen states */
    const expect = {
      "first-run": "document.querySelectorAll('#panel-1-body [role=option]').length === 0 && /Add your first project/.test(document.getElementById('graph').textContent) && document.querySelectorAll('#strip .pane').length === 0",
      "empty": "document.querySelectorAll('#panel-1-body [role=option]').length === 24 && /No agents in this project/.test(document.getElementById('graph').textContent) && /Nothing needs you/.test(document.getElementById('panel-4-body').textContent)",
      "loading": "document.querySelectorAll('#window [role=status] .skeleton, #window .graph__skeleton .skeleton').length >= 12 && /Restoring/.test(document.getElementById('statusbar').textContent)",
      "partial": "!!document.querySelector('#banners .spinner') && document.querySelectorAll('#panel-2-body .status--starting').length === 3",
      "error": "!!document.querySelector('#banners [role=alert]') && document.querySelectorAll('#strip .pane.is-stale').length === 2 && /Core disconnected/.test(document.getElementById('statusbar').textContent)",
      "offline": "!!document.querySelector('#banners .banner--warning') && /Waiting for network/.test(document.getElementById('panel-2-body').textContent) && /Offline/.test(document.getElementById('statusbar').textContent)",
      "denied": "/cannot read this folder/.test(document.getElementById('graph').textContent) && /macOS has not given Talos access/.test(document.getElementById('graph').textContent)",
      "success": "document.querySelectorAll('#banners .banner').length === 0 && document.querySelectorAll('#strip .pane').length === 2"
    };
    for (const state of Object.keys(expect)) {
      await set("state", state);
      await b.sleep(150);
      check("state " + state + ": expected content", await ev(expect[state]));
      check("state " + state + ": nothing overflows", await noOverflow("#window") && await noOverflow("#titlebar") && await noOverflow("#statusbar"));
      await b.shot(out + "/p2-state-" + state + ".png");
    }
    check("no errors across states", b.errors.length === 0, b.errors.join(" | "));

    /* error: retry with backoff */
    await set("state", "error");
    await b.clickOn("#banners [data-retry]");
    await b.sleep(300);
    check("Retry: attempt 1 is shown and the button is busy", await ev("/attempt 1 of 3/.test(document.getElementById('banners').textContent) && document.querySelector('#banners [data-retry]').getAttribute('aria-disabled') === 'true'"));
    await b.sleep(1500);
    check("Retry: backs off before attempt 2", await ev("/attempt 2 of 3/.test(document.getElementById('banners').textContent)"));
    await b.sleep(5200);
    check("Retry: attempt 3 reconnects and returns to Success", (await ev("Talos.settings.get('state')")) === "success" && (await count("#banners .banner")) === 0 && (await count(".toast--success")) >= 1);
    await ev("document.querySelectorAll('.toast [data-toast-close]').forEach((n) => n.click())");

    /* offline: queue and flush */
    await set("state", "offline");
    await ev("document.getElementById('router-input').focus()");
    await b.type("status");
    await b.key("Enter");
    await ev("document.getElementById('router-input').focus()");
    await b.type("plan");
    await b.key("Enter");
    check("offline: router commands are queued and counted", (await ev("Talos.app.layout.routerQueue.length")) === 2 && await ev("/2 commands queued/.test(document.getElementById('statusbar').textContent) && /2 router commands are queued/.test(document.getElementById('banners').textContent)"));
    await b.shot(out + "/p2-08-offline-queue.png");
    await set("state", "success");
    await b.sleep(1300);
    check("back online: the queue is sent and cleared", (await ev("Talos.app.layout.routerQueue.length")) === 0 && await ev("/2 queued commands sent/.test(document.body.textContent)"));
    await ev("document.querySelectorAll('.toast [data-toast-close]').forEach((n) => n.click())");

    /* ---------------------------------------- window controls and simulation */
    await b.clickOn(".titlebar .winctl--minimize");
    check("minimize hides the window and focuses Restore", await ev("document.getElementById('window').hidden && document.activeElement.id === 'window-restore'"));
    await b.key("Enter");
    check("Restore brings the window back", !(await ev("document.getElementById('window').hidden")));
    await b.clickOn("#simulate-btn");
    await ev("[...document.querySelectorAll('.menu .menu__item')].find((n) => /Unexpected/.test(n.textContent)).click()");
    await b.sleep(1000);
    check("crash and relaunch: layout restored with a recovery banner", (await count("#banners .banner--success")) === 1 && (await count("#strip .pane")) === 2);
    await b.shot(out + "/p2-09-crash-recovery.png");
    await b.clickOn("#banners [data-dismiss=crash]");
    await b.clickOn("#simulate-btn");
    await ev("[...document.querySelectorAll('.menu .menu__item')].find((n) => /Update/.test(n.textContent)).click()");
    check("update ready: banner and status bar item", (await count("#banners .banner--info")) === 1 && (await count("#statusbar [data-show-update]")) === 1);
    await b.clickOn("#banners [data-dismiss=update]");
    check("dismissing the update banner keeps the status bar item", (await count("#banners .banner")) === 0 && (await count("#statusbar [data-show-update]")) === 1);

    /* -------------------------------------- Windows: the terminal keeps Ctrl */
    await set("platform", "windows");
    await ev("(Talos.app.run('rail-left'), 1)");
    const depth = await ev("Talos.app.undoDepth()");
    await ev("document.querySelector('#strip .pane__term').focus()");
    await b.key("z", { mods: CTRL });
    check("Windows: Ctrl+Z inside a terminal is left to the terminal", (await ev("Talos.app.undoDepth()")) === depth);
    await ev("document.getElementById('stage').focus()");
    await b.key("z", { mods: CTRL });
    check("Windows: Ctrl+Z outside a terminal undoes", (await ev("Talos.app.undoDepth()")) === depth - 1);
    await ev("document.querySelector('#strip .pane__term').focus()");
    await b.key("k", { mods: CTRL | SHIFT });
    check("Windows: Ctrl+Shift+K opens the palette from a terminal", await ev("!!document.querySelector('dialog.palette[open]')"));
    await b.key("Escape");
    await b.key("1", { mods: ALT, code: "Digit1" });
    check("Windows: Alt+1 focuses pane 1", await ev("document.activeElement.closest('.pane')?.getAttribute('data-pane') === 's3'"));
    await set("platform", "macos");

    /* ------------------------------------- RTL, pseudo-localization, scaling */
    await set("direction", "rtl");
    check("RTL: the left rail is on the right", await ev("document.getElementById('rail-left').getBoundingClientRect().left > document.getElementById('stage').getBoundingClientRect().left"));
    check("RTL: nothing overflows", await noOverflow("#window") && await noOverflow("#titlebar") && await noOverflow("#statusbar"));
    await b.shot(out + "/p2-10-rtl.png");
    await set("direction", "pseudo");
    await b.sleep(200);
    check("pseudo (+30%): nothing overflows", await noOverflow("#window") && await noOverflow("#titlebar") && await noOverflow("#statusbar") && await noOverflow("#stage-bar"));
    check("pseudo: project and session names are not altered", await ev("document.querySelector('#panel-1-body [data-value=p2] .list__title').textContent === 'helios-web'"));
    await b.shot(out + "/p2-11-pseudo.png");
    await b.clickOn("#win-size [data-value=min]");
    await set("scale", "150");
    await b.sleep(300);
    check("narrow pane header shows whole badges or none", await ev("[...document.querySelectorAll('.pane__meta')].every((m) => { const r = m.getBoundingClientRect(); return [...m.children].every((c) => { const k = c.getBoundingClientRect(); return k.top >= r.bottom || (k.left >= r.left - 1 && k.right <= r.right + 1); }); })"));
    check("pseudo + 150% at the minimum window: nothing overflows", await noOverflow("#window") && await noOverflow("#titlebar") && await noOverflow("#statusbar") && await noOverflow("#stage-bar"));
    await b.shot(out + "/p2-12-min-150-pseudo.png");
    await set("direction", "ltr");
    await b.sleep(200);
    check("150% at the minimum window: nothing overflows", await noOverflow("#window") && await noOverflow("#titlebar") && await noOverflow("#statusbar") && await noOverflow("#stage-bar"));
    await b.shot(out + "/p2-13-min-150.png");
    await set("scale", "100");
    await set("density", "compact");
    await b.clickOn("#win-size [data-value=default]");
    await b.sleep(200);
    await b.shot(out + "/p2-14-compact.png");
    await set("density", "comfortable");

    /* ------------------------------------------------------------ deep link */
    await fresh("theme=dark&platform=macos");
    await b.goto(base + "?theme=dark&platform=macos&link=1#/session/s2");
    await b.sleep(500);
    check("deep link #/session/s2 opens that pane", (await ev("Talos.app.layout.openPaneIds.join()")) === "s2");
    await b.shot(out + "/p2-15-macos-dark-pane.png");
    await ev("(Talos.app.run('board'), 1)");
    await b.sleep(200);
    const boardW = await ev("[Math.round(document.querySelector('#strip .pane--board').getBoundingClientRect().width), document.getElementById('strip').clientWidth]");
    check("Open Board adds a board pane: 680px, or the strip's width when that is less", boardW[0] === Math.max(560, Math.min(680, boardW[1] - 8)), boardW.join(" in "));
    check("no errors at the end", b.errors.length === 0, b.errors.join(" | "));
  } catch (e) {
    check("QA script ran to the end", false, e.message);
  } finally {
    await b.close();
  }

  let failed = 0;
  results.forEach((r) => {
    if (!r.ok) failed++;
    console.log((r.ok ? "PASS  " : "FAIL  ") + r.name + (r.detail !== undefined && r.detail !== "" && (!r.ok || typeof r.detail !== "boolean") ? "  [" + r.detail + "]" : ""));
  });
  console.log("\n" + (results.length - failed) + "/" + results.length + " checks passed");
  process.exit(failed ? 1 : 0);
})();
