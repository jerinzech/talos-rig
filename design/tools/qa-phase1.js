// SPDX-License-Identifier: Apache-2.0
/* Phase 1 QA: loads showcase.html in headless Chrome, checks for errors,
   exercises keyboard behaviour and captures screenshots. */
const path = require("path");
const { launch } = require("./cdp");
const base = "file://" + encodeURI(path.resolve(__dirname, "../prototype/showcase.html"));
const out = path.resolve(__dirname, "../.qa");
const results = [];
const check = (name, ok, detail) => { results.push({ name, ok: !!ok, detail }); };

(async () => {
  const b = await launch({ width: 1440, height: 900 });
  try {
    await b.goto(base + "?theme=light&platform=macos");
    await b.eval("localStorage.clear()");
    await b.goto(base + "?theme=light&platform=macos");

    check("sections rendered", (await b.eval("document.querySelectorAll('.sc-section').length")) === 17, await b.eval("document.querySelectorAll('.sc-section').length"));
    check("icons hydrated (no placeholders left)", (await b.eval("document.querySelectorAll('i[data-icon], i[data-status], i[data-logo]').length")) === 0);
    check("no missing string keys shown", !(await b.eval("/\\b(test|table|palette|status|signals|action)\\.[a-z-]+(\\.[a-z-]+)?\\b/.test(document.body.innerText.replace(/--[\\w-]+/g,''))")), await b.eval("(document.body.innerText.replace(/--[\\w-]+/g,'').match(/\\b(test|table|palette|status|signals|action)\\.[a-z-]+(\\.[a-z-]+)?\\b/)||[''])[0]"));
    check("contrast table: all pass (light)", (await b.eval("document.querySelectorAll('#sc-contrast .badge--danger').length")) === 0);
    const rendered = await b.eval("document.querySelectorAll('#sc-table tr[data-index]').length");
    check("table virtualized (10,000 rows, <80 in DOM)", rendered > 5 && rendered < 80, rendered);

    // --- Virtual table scroll + keyboard
    await b.eval("document.querySelector('#sc-table').scrollTop = 140000");
    await b.sleep(150);
    const firstIdx = await b.eval("+document.querySelector('#sc-table tr[data-index]').dataset.index");
    check("table scrolls to far rows", firstIdx > 4000, firstIdx);
    await b.eval("document.querySelector('#sc-table').scrollTop = 0; document.querySelector('#sc-table').focus()");
    await b.sleep(100);
    await b.key("ArrowDown"); await b.key("ArrowDown"); await b.key("End");
    check("table keyboard: End selects last row", (await b.eval("document.querySelector('#sc-table tr[aria-selected=\"true\"]')?.dataset.index")) === "9999");
    await b.key("Home");

    // --- Command palette via Cmd+K
    await b.key("k", { mods: 4 });
    check("palette opens on Cmd+K", await b.eval("!!document.querySelector('dialog.palette[open]')"));
    check("palette focus in input", await b.eval("document.activeElement.classList.contains('palette__input')"));
    await b.type("dark");
    check("palette filters", (await b.eval("document.querySelector('.palette__item[aria-selected=\"true\"] .palette__title').textContent")) === "Theme: Dark");
    await b.shot(out + "/palette-light.png");
    await b.key("Enter");
    check("palette runs command (theme -> dark)", (await b.eval("document.documentElement.dataset.theme")) === "dark");
    check("palette closed", !(await b.eval("!!document.querySelector('dialog.palette[open]')")));
    check("contrast table: all pass (dark)", (await b.eval("document.querySelectorAll('#sc-contrast .badge--danger').length")) === 0);

    // --- Dialog: focus trap, validation, Esc, focus return
    await b.eval("document.querySelector('#sc-dialog-open').focus()");
    await b.key("Enter");
    check("dialog opens", await b.eval("document.querySelector('#sc-dialog').open"));
    check("dialog autofocus on name", (await b.eval("document.activeElement.id")) === "sc-f-name");
    let inside = true;
    for (let i = 0; i < 8; i++) { await b.key("Tab"); inside = inside && (await b.eval("document.querySelector('#sc-dialog').contains(document.activeElement)")); }
    check("dialog traps Tab", inside);
    await b.eval("document.querySelector('#sc-dialog button[type=submit]').click()");
    check("dialog validates empty name", await b.eval("document.querySelector('#sc-dialog').open && document.querySelector('#sc-f-name').getAttribute('aria-invalid') === 'true' && document.activeElement.id === 'sc-f-name'"));
    await b.shot(out + "/dialog-dark.png");
    await b.key("Escape");
    check("dialog closes on Esc and returns focus", await b.eval("!document.querySelector('#sc-dialog').open && document.activeElement.id === 'sc-dialog-open'"));

    // --- Menu button keyboard
    await b.eval("document.querySelector('#sc-menu-btn').focus()");
    await b.sleep(300);
    await b.key("ArrowDown");
    check("menu opens with first item focused", (await b.eval("document.activeElement.textContent")).includes("Open Pane"));
    await b.key("End"); await b.key("ArrowUp"); await b.key("ArrowUp"); // -> Mode (submenu) ... Copy then Mode
    await b.key("ArrowDown"); // Copy
    await b.key("ArrowRight");
    check("submenu opens with ArrowRight", (await b.eval("document.querySelectorAll('.menu.layer').length")) === 2 && (await b.eval("document.activeElement.textContent")).includes("PTY Device"));
    await b.shot(out + "/menu-dark.png");
    await b.key("ArrowLeft");
    check("submenu closes with ArrowLeft", (await b.eval("document.querySelectorAll('.menu.layer').length")) === 1);
    await b.key("Escape");
    check("menu Esc returns focus to button", (await b.eval("document.activeElement.id")) === "sc-menu-btn" && (await b.eval("document.querySelectorAll('.menu.layer').length")) === 0);

    // --- Menubar
    await b.eval("document.querySelector('#sc-menubar button').focus()");
    await b.key("ArrowRight"); await b.key("ArrowDown");
    check("menubar opens File", (await b.eval("document.activeElement.textContent")).includes("Add Project"));
    await b.key("ArrowRight");
    check("menubar ArrowRight moves to Edit menu", (await b.eval("document.activeElement.textContent")).includes("Undo"));
    await b.key("Escape");

    // --- Context menu via Ctrl+Return
    await b.eval("document.querySelector('#sc-context').focus()");
    await b.key("Enter", { mods: 2 });
    check("context menu via Ctrl+Return", (await b.eval("document.querySelectorAll('.menu.layer').length")) === 1);
    await b.key("Escape");
    check("context menu returns focus", (await b.eval("document.activeElement.id")) === "sc-context");

    // --- Tree
    await b.eval("document.querySelector('#sc-tree [role=treeitem]').focus()");
    await b.key("ArrowDown"); await b.key("ArrowDown"); await b.key(" ");
    check("tree arrows + Space select", (await b.eval("document.querySelector('#sc-tree [aria-selected=\"true\"] .tree__label').textContent")) === "test agent");
    await b.key("Home"); await b.key("ArrowLeft");
    check("tree ArrowLeft collapses", (await b.eval("document.querySelector('#sc-tree [role=treeitem]').getAttribute('aria-expanded')")) === "false");
    await b.key("ArrowRight");

    // --- Splitter keyboard
    await b.eval("localStorage.removeItem('talos.showcase.split.left'); document.querySelector('#sc-splitter-a').focus()");
    const before = await b.eval("+document.querySelector('#sc-splitter-a').getAttribute('aria-valuenow')");
    await b.key("ArrowRight"); await b.key("ArrowRight", { mods: 8 });
    const after = await b.eval("+document.querySelector('#sc-splitter-a').getAttribute('aria-valuenow')");
    check("splitter arrows resize (16 + 64)", after - before === 80, `${before} -> ${after}`);
    await b.key("Home");
    check("splitter Home = min", (await b.eval("+document.querySelector('#sc-splitter-a').getAttribute('aria-valuenow')")) === 208);
    await b.key("Enter");
    check("splitter Enter resets", (await b.eval("+document.querySelector('#sc-splitter-a').getAttribute('aria-valuenow')")) === 264);
    // drag
    const c = await b.center("#sc-splitter-a");
    await b.mouse("mouseMoved", c.x, c.y, { buttons: 0 }); await b.mouse("mousePressed", c.x, c.y);
    for (let i = 1; i <= 6; i++) { await b.mouse("mouseMoved", c.x + i * 10, c.y); await b.sleep(20); }
    await b.mouse("mouseReleased", c.x + 60, c.y); await b.sleep(80);
    check("splitter drag resizes", (await b.eval("+document.querySelector('#sc-splitter-a').getAttribute('aria-valuenow')")) === 324, await b.eval("document.querySelector('#sc-splitter-a').getAttribute('aria-valuenow')"));
    await b.eval("document.querySelector('#sc-splitter-a').focus()"); await b.key("Enter");

    // --- Panel collapse
    await b.eval("document.querySelector('#sc-state-panel .panel__toggle').click()");
    check("panel collapses", await b.eval("document.querySelector('#sc-state-panel').classList.contains('is-collapsed') && document.querySelector('#sc-state-panel .panel__toggle').getAttribute('aria-expanded') === 'false'"));
    await b.eval("document.querySelector('#sc-state-panel .panel__toggle').click()");

    // --- Test toolbar
    await b.key("`", { mods: 2, code: "Backquote" });
    check("test toolbar toggles with Ctrl+`", await b.eval("!document.querySelector('.test-toolbar').hidden"));
    for (const st of ["first-run", "empty", "loading", "partial", "error", "offline", "denied", "success"]) {
      await b.eval(`Talos.settings.set('state', '${st}')`);
      const txt = await b.eval("document.querySelector('#sc-state-body').innerText.trim().length + document.querySelector('#sc-state-body').querySelectorAll('.skeleton').length");
      check("screen state renders: " + st, txt > 0);
    }

    // --- Toasts + tabs + segmented in toolbar
    await b.eval("document.querySelector('[data-toast=undo]').click()");
    check("toast shows with Undo", await b.eval("!!document.querySelector('.toast-region .toast [data-toast-action]')"));
    await b.eval("document.querySelector('#tab-a').focus()"); await b.key("ArrowRight");
    check("tabs arrow activates next", await b.eval("document.querySelector('#tab-b').getAttribute('aria-selected') === 'true' && !document.querySelector('#tabp-b').hidden && document.querySelector('#tabp-a').hidden"));

    // --- Focus visibility sample: every focusable element shows an indicator
    const noRing = await b.eval(`(() => {
      const bad = [];
      const els = [...document.querySelectorAll('button, a[href], input, select, textarea, [tabindex="0"]')].filter(e => e.offsetParent && !e.disabled && e.tabIndex >= 0 && !e.closest('.test-toolbar'));
      for (const el of els) {
        el.focus({ focusVisible: true, preventScroll: true });
        if (document.activeElement !== el) continue;
        const targets = [el, el.parentElement, el.querySelector(':scope > .tree__row'), el.closest('.palette__search'), el.closest('.input-wrap')].filter(Boolean);
        const ok = targets.some(t => { const cs = getComputedStyle(t); const after = getComputedStyle(t, '::after');
          return (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2) || /inset/.test(cs.boxShadow) && cs.boxShadow.includes('px') && t.matches(':focus-within, :focus') && cs.boxShadow !== 'none' || (after.backgroundColor !== 'rgba(0, 0, 0, 0)' && t.classList.contains('splitter')); });
        if (!ok) bad.push(el.tagName + '.' + el.className + '#' + el.id);
      }
      return { total: els.length, bad: bad.slice(0, 12) };
    })()`);
    check("every focusable element has a visible focus indicator", noRing.bad.length === 0, JSON.stringify(noRing));

    // --- Screen pieces (phase 3): approval card, board card, scope card, event row
    await b.eval("document.querySelectorAll('.toast').forEach(t => t.remove()); document.querySelector('#screens').scrollIntoView()");
    await b.sleep(150);
    const pieces = await b.eval(`JSON.stringify({ ap: document.querySelectorAll('#sc-approvals .approval').length, kc: document.querySelectorAll('#sc-kcards .kcard').length, sk: document.querySelectorAll('#sc-kcards .kcard--skeleton, #sc-kcards .kcol__hint').length, sc: document.querySelectorAll('#sc-scopes .scope').length, ev: document.querySelectorAll('#sc-events .event').length, evAll: document.querySelectorAll('#sc-events-all .event').length })`);
    check("screen pieces: 4 approval cards, 6 board cards + skeleton + drop hint, 3 scope cards, 2 event lists", pieces === JSON.stringify({ ap: 4, kc: 6, sk: 2, sc: 3, ev: 8, evAll: 8 }), pieces);
    const stops = await b.eval(`JSON.stringify(['#sc-approvals .approval', '#sc-kcards .kcard'].map(s => [...document.querySelectorAll(s)].filter(c => c.tabIndex === 0).length))`);
    check("screen pieces: approval cards and board cards are one Tab stop each", stops === "[1,1]", stops);
    const strayBtn = await b.eval(`[...document.querySelectorAll('#sc-approvals .approval, #sc-kcards .kcard')].filter(c => c.tabIndex !== 0).some(c => [...c.querySelectorAll('button')].some(x => x.tabIndex === 0))`);
    check("screen pieces: buttons of unfocused cards are out of the Tab order", strayBtn === false);
    await b.eval("document.querySelector('#sc-approvals .approval').focus()");
    await b.key("ArrowRight");
    check("approval card: Arrow moves to the next card and brings its buttons into the Tab order", await b.eval(`(() => { const c = document.querySelectorAll('#sc-approvals .approval')[1]; return document.activeElement === c && [...c.querySelectorAll('button')].every(x => x.tabIndex === 0) && document.querySelectorAll('#sc-approvals .approval[tabindex="0"]').length === 1; })()`));
    await b.key("Home");
    await b.key("a"); await b.sleep(120);
    check("approval card: A answers for the focused card", /approved/i.test(await b.eval("(document.querySelector('.toast__title') || {}).textContent || ''")), await b.eval("(document.querySelector('.toast__title') || {}).textContent"));
    await b.eval("document.querySelectorAll('.toast').forEach(t => t.remove())");
    await b.key("End"); await b.key("d"); await b.sleep(120);
    check("approval card: a blocked card explains instead of deciding", /paused/i.test(await b.eval("(document.querySelector('.toast__title') || {}).textContent || ''")));
    await b.eval("document.querySelectorAll('.toast').forEach(t => t.remove())");
    check("approval card: a long command scrolls inside the card", await b.eval("(() => { const pre = document.querySelectorAll('#sc-approvals .approval__cmd')[1]; return pre.scrollHeight > pre.clientHeight + 4 || pre.scrollWidth > pre.clientWidth + 4; })()"));
    check("approval card: blocked buttons are aria-disabled, not removed", (await b.eval("document.querySelectorAll('#sc-approvals [aria-disabled=\"true\"]').length")) === 4);
    const clamp = await b.eval(`(() => { const c = document.querySelectorAll('#sc-kcards .kcard')[2]; const t = c.querySelector('.kcard__title'), d = c.querySelector('.kcard__desc'); const lh = e => parseFloat(getComputedStyle(e).lineHeight); return JSON.stringify([Math.round(t.clientHeight / lh(t)), Math.round(d.clientHeight / lh(d)), t.scrollHeight > t.clientHeight, d.scrollHeight > d.clientHeight]); })()`);
    check("board card: title stops at 2 lines and description at 3", clamp === "[2,3,true,true]", clamp);
    await b.eval("document.querySelector('#sc-kcards .kcard').focus()");
    await b.key("ArrowDown");
    check("board card: Arrow moves between cards", await b.eval("document.activeElement === document.querySelectorAll('#sc-kcards .kcard')[1]"));
    const scopeBefore = await b.eval("document.querySelector('#sc-scopes .scope__counts').textContent");
    await b.eval("document.querySelector('#sc-scopes [data-sc-scope=\"a\"] [aria-checked=\"true\"]').focus()");
    await b.key("ArrowRight"); await b.key("ArrowRight"); await b.sleep(120);
    check("scope card: choosing Project recounts and keeps focus on the control", await b.eval("document.activeElement.getAttribute('data-value') === 'project' && document.activeElement.getAttribute('aria-checked') === 'true'") && (await b.eval("document.querySelector('#sc-scopes .scope__counts').textContent")) !== scopeBefore, scopeBefore);
    check("scope card: a zero count is marked and still a button", (await b.eval("document.querySelectorAll('#sc-scopes button.scope__count.is-zero').length")) >= 3);
    await b.eval("document.querySelector('#sc-events').focus()");
    await b.key("ArrowDown"); await b.key("ArrowDown");
    check("event row: arrows move the selection; the list keeps focus", await b.eval("document.activeElement.id === 'sc-events' && document.activeElement.getAttribute('aria-activedescendant') === 'sc-events-2' && document.querySelector('#sc-events-2').getAttribute('aria-selected') === 'true' && getComputedStyle(document.querySelector('#sc-events-2')).backgroundColor !== 'rgba(0, 0, 0, 0)'"));
    check("event row: fixed height of 44px", (await b.eval("Math.round(document.querySelector('#sc-events .event').getBoundingClientRect().height)")) === 44);
    check("event row: a long message is cut and kept in full in its title", await b.eval("(() => { const m = document.querySelector('#sc-events-all .event__msg'); return m.scrollWidth > m.clientWidth && m.title === m.textContent; })()"));
    check("event row: project name leads the row in All", await b.eval("document.querySelector('#sc-events-all .event__who').textContent.indexOf(Talos.mock.projects[1].name) === 0"));
    // --- Graph pieces (revision 2): project sizes, outline tree, activity rows
    const pw = await b.eval("JSON.stringify(['focus', 'passive', 'inactive'].map((k) => { const n = document.querySelector('#sc-nodes .node--' + k); return [Math.round(n.getBoundingClientRect().width), getComputedStyle(n).borderTopStyle]; }))");
    check("project node: three sizes (240, 176, 120) and the inactive one is dashed", pw === JSON.stringify([[240, "solid"], [176, "solid"], [120, "dashed"]]), pw);
    check("outline tree: five items, two levels, one Tab stop, the pointer shortcut is hidden from assistive technology", (await b.eval("document.querySelectorAll('#sc-gtree [role=tree] [role=treeitem]').length")) === 5 && (await b.eval("document.querySelectorAll('#sc-gtree [role=treeitem][aria-level=\"2\"]').length")) === 1 &&
      (await b.eval("[...document.querySelectorAll('#sc-gtree [role=tree] .node')].filter((n) => n.tabIndex === 0).length")) === 1 && (await b.eval("[...document.querySelectorAll('#sc-gtree .gnode__action')].every((n) => n.tabIndex === -1 && n.getAttribute('aria-hidden') === 'true')")));
    check("outline tree: grows upward and indents the sub-agent by 20", await b.eval("(() => { const r = (i) => document.querySelectorAll('#sc-gtree [role=treeitem]')[i].getBoundingClientRect(); return r(0).top > r(1).top && r(3).top < r(2).top && Math.abs(r(3).left - r(2).left - 20) < 1 && document.querySelector('#sc-gtree .graph__foot .node').getBoundingClientRect().top > r(0).bottom; })()"));
    await b.eval("document.querySelector('#sc-gtree .node[tabindex=\"0\"]').focus()");
    await b.key("ArrowUp");
    check("outline tree: Arrow Up moves to the node above", (await b.eval("document.activeElement.querySelector('.node__name').textContent")) === "test agent");
    check("activity rows: seven rows with waiting, completed and error results, each fully named", (await b.eval("document.querySelectorAll('#sc-actions .event--action').length")) === 7 && (await b.eval("['waiting', 'done', 'error'].every((k) => !!document.querySelector('#sc-actions .status--' + k))")) &&
      /^Asked for approval: .+\. Waiting for approval\. /.test(await b.eval("document.querySelector('#sc-actions .event').getAttribute('aria-label')")));
    check("activity rows: nothing overflows the 264px column", await b.eval("(() => { const l = document.getElementById('sc-actions'); return l.scrollWidth <= l.clientWidth + 1 && [...l.querySelectorAll('.event__when')].every((n) => n.getBoundingClientRect().right <= l.getBoundingClientRect().right); })()"));
    check("screen pieces: no duplicate ids on the page", (await b.eval("(() => { const ids = [...document.querySelectorAll('[id]')].map(e => e.id); return ids.length - new Set(ids).size; })()")) === 0);
    check("screen pieces: all targets are at least 24x24", (await b.eval(`[...document.querySelectorAll('#screens button')].filter(e => { const r = e.getBoundingClientRect(); return r.width < 24 || r.height < 24; }).length`)) === 0);
    await b.eval("document.querySelectorAll('.toast').forEach(t => t.remove())");

    // --- Screenshots across settings
    await b.eval("Talos.settings.toggleToolbar(false); document.querySelectorAll('.toast').forEach(t => t.remove())");
    const shots = [
      ["light", "comfortable", "ltr", "100"], ["dark", "comfortable", "ltr", "100"], ["high-contrast", "comfortable", "ltr", "100"],
    ];
    for (const [theme, density, direction, scale] of shots) {
      await b.goto(`${base}?theme=${theme}&density=${density}&direction=${direction}&scale=${scale}`);
      const tag = `${theme}`;
      check(`contrast table: all pass (${theme})`, (await b.eval("document.querySelectorAll('#sc-contrast .badge--danger').length")) === 0);
      for (const sec of ["overview", "status", "buttons", "forms", "bars", "lists", "table", "menus", "overlays", "layout", "feedback", "domain", "screens"]) {
        await b.shot(`${out}/${tag}-${sec}.png`, "#" + sec, 8);
      }
    }
    await b.goto(`${base}?theme=light&density=compact&direction=rtl&scale=100`);
    for (const sec of ["overview", "bars", "lists", "layout", "domain", "screens"]) await b.shot(`${out}/rtl-compact-${sec}.png`, "#" + sec, 8);
    await b.goto(`${base}?theme=light&direction=pseudo&scale=150&toolbar=1`);
    for (const sec of ["buttons", "bars", "feedback", "screens"]) await b.shot(`${out}/pseudo-150-${sec}.png`, "#" + sec, 8);
    await b.eval("scrollTo(0,0)"); await b.sleep(100);
    await b.shot(`${out}/pseudo-150-viewport.png`);
    check("pseudo-localization applied", /\[.*[éöåûî]\]/.test(await b.eval("document.querySelector('#buttons-h').textContent")));
    await b.goto(`${base}?theme=dark&motion=reduced`);
    check("reduced motion: durations are 0", (await b.eval("getComputedStyle(document.documentElement).getPropertyValue('--duration-base').trim()")) === "0ms");
    check("reduced motion: spinner not animating", (await b.eval("getComputedStyle(document.querySelector('.spinner')).animationDuration")) !== "0.8s");

    // --- Platform: shortcut labels, type ramp, radii, dialog button order
    await b.size(1440, 900);
    const plat = async (p) => { await b.goto(`${base}?theme=light&platform=${p}`); };
    const lbl = "document.querySelector('#sc-palette-btn kbd').textContent";
    const footer = "[...document.querySelectorAll('dialog[open] .dialog__footer .btn')].map(x => x.value).join(',')";
    const openConfirm = async () => { await b.eval("(Talos.ui.confirm({ title: 'End session?', body: 'x', confirmLabel: 'End Session', danger: true }), 1)"); await b.sleep(120); };
    await plat("macos");
    check("macOS: palette label", (await b.eval(lbl)) === "\u2318K", await b.eval(lbl));
    check("macOS: body text 13px", (await b.eval("getComputedStyle(document.body).fontSize")) === "13px", await b.eval("getComputedStyle(document.body).fontSize"));
    await openConfirm();
    check("macOS: dialog order Cancel, action", (await b.eval(footer)) === "cancel,confirm", await b.eval(footer));
    check("macOS: destructive dialog focuses Cancel", (await b.eval("document.activeElement.value")) === "cancel");
    await b.key("Escape");
    await plat("windows");
    check("Windows: data-platform set", (await b.eval("document.documentElement.dataset.platform")) === "windows");
    check("Windows: palette label", (await b.eval(lbl)) === "Ctrl+Shift+K", await b.eval(lbl));
    check("Windows: body text 14px", (await b.eval("getComputedStyle(document.body).fontSize")) === "14px", await b.eval("getComputedStyle(document.body).fontSize"));
    check("Windows: control radius 4px, dialog radius 8px", (await b.eval("getComputedStyle(document.querySelector('.btn')).borderRadius + ' ' + getComputedStyle(document.querySelector('#sc-dialog')).borderRadius")) === "4px 8px");
    check("Windows: redo label", (await b.eval("Talos.keys.label('key:redo')")) === "Ctrl+Y");
    await openConfirm();
    check("Windows: dialog order action, Cancel", (await b.eval(footer)) === "confirm,cancel", await b.eval(footer));
    check("Windows: destructive dialog still focuses Cancel", (await b.eval("document.activeElement.value")) === "cancel");
    await b.key("Escape");
    await b.eval("document.querySelector('#sc-menu-btn').focus()"); await b.sleep(300); await b.key("ArrowDown");
    check("Windows: menu shortcut label", (await b.eval("[...document.querySelectorAll('.menu.layer .menu__shortcut')].map(x => x.textContent).join('|')")).includes("Ctrl+Shift+W"), await b.eval("[...document.querySelectorAll('.menu.layer .menu__shortcut')].map(x => x.textContent).join('|')"));
    await b.key("Escape");
    for (const sec of ["overview", "buttons", "bars", "menus", "overlays", "domain"]) await b.shot(`${out}/windows-${sec}.png`, "#" + sec, 8);
    await b.eval("Talos.settings.set('platform', 'linux')");
    check("Linux: live switch updates labels", (await b.eval(lbl)) === "Ctrl+Shift+K" && (await b.eval("Talos.keys.label('key:redo')")) === "Ctrl+Shift+Z" && (await b.eval("Talos.keys.label('key:shortcuts')")) === "Ctrl+?");
    check("Linux: body text 15px", (await b.eval("getComputedStyle(document.body).fontSize")) === "15px", await b.eval("getComputedStyle(document.body).fontSize"));
    await openConfirm();
    check("Linux: dialog order Cancel, action", (await b.eval(footer)) === "cancel,confirm", await b.eval(footer));
    await b.key("Escape");
    for (const sec of ["overview", "bars", "domain"]) await b.shot(`${out}/linux-${sec}.png`, "#" + sec, 8);
    check("terminal placeholder holds no Talos controls", (await b.eval("document.querySelectorAll('#sc-term button, #sc-term a, #sc-term [role=group]').length")) === 0);
    check("no TUI / Raw toggle left", !(await b.eval("/\\bTUI\\b|\\bRaw\\b/.test(document.body.innerText)")));

    // --- Forced colours (Windows contrast themes)
    await plat("windows");
    await b.media([{ name: "forced-colors", value: "active" }]);
    check("forced colours: emulation active", await b.eval("matchMedia('(forced-colors: active)').matches"));
    check("forced colours: selection has a frame", (await b.eval("getComputedStyle(document.querySelector('.list__item[aria-selected=\"true\"], .list__item.is-selected')).outlineStyle")) === "solid");
    for (const sec of ["buttons", "forms", "lists", "feedback"]) await b.shot(`${out}/forced-${sec}.png`, "#" + sec, 8);
    await b.media([]);

    // --- Horizontal overflow at minimum window width
    await b.size(1120, 700);
    await b.goto(`${base}?theme=light`);
    check("no horizontal page overflow at 1120px", await b.eval("document.documentElement.scrollWidth <= document.documentElement.clientWidth"), await b.eval("document.documentElement.scrollWidth + ' vs ' + document.documentElement.clientWidth"));
    await b.goto(`${base}?theme=light&scale=150&direction=pseudo`);
    check("no horizontal page overflow at 1120px, 150% + pseudo", await b.eval("document.documentElement.scrollWidth <= document.documentElement.clientWidth"), await b.eval("document.documentElement.scrollWidth + ' vs ' + document.documentElement.clientWidth"));
    for (const p of ["windows", "linux"]) {
      await b.goto(`${base}?theme=light&platform=${p}`);
      check(`no horizontal page overflow at 1120px (${p})`, await b.eval("document.documentElement.scrollWidth <= document.documentElement.clientWidth"), await b.eval("document.documentElement.scrollWidth + ' vs ' + document.documentElement.clientWidth"));
      await b.goto(`${base}?theme=light&platform=${p}&scale=150&direction=pseudo`);
      check(`no horizontal page overflow at 1120px, 150% + pseudo (${p})`, await b.eval("document.documentElement.scrollWidth <= document.documentElement.clientWidth"), await b.eval("document.documentElement.scrollWidth + ' vs ' + document.documentElement.clientWidth"));
    }
  } catch (e) {
    check("QA script completed", false, e.message);
  }
  check("no console errors or exceptions", b.errors.length === 0, b.errors.slice(0, 8).join(" | "));
  await b.close();
  const failed = results.filter((r) => !r.ok);
  for (const r of results) console.log((r.ok ? "PASS " : "FAIL ") + r.name + (r.ok || r.detail === undefined ? "" : "  -> " + r.detail));
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
})();
