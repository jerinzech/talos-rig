// SPDX-License-Identifier: Apache-2.0
/* ==========================================================================
   Talos screens: the four anchored panels (phase 3)
   --------------------------------------------------------------------------
   Panel 1  Projects            grouped list, PTY count, task progress
   Panel 2  Agents & PTYs       tree with a Current / All filter
   Panel 3  Event Bus           virtualized list, filter, follow-newest
   Panel 4  Approvals & Rig     approval cards, Approve All, telemetry

   Each renderer handles every screen state. The shell (js/app.js) calls
   Talos.screens.p1 … p4 with the panel body whenever something changes.
   Also here: helpers shared by the other screen files.
   ========================================================================== */
(function (global) {
  "use strict";

  var Talos = global.Talos;
  var doc = document;
  var ui = Talos.ui;
  var t = Talos.t;
  var mock = Talos.mock;
  var icon = Talos.icon;
  var glyph = Talos.status;
  var i18n = Talos.i18n;
  var esc = ui.esc;
  var sh = Talos.shell;
  var screens = Talos.screens;
  var px = ui.cssPx;

  /* ------------------------------------------------------------------------
     Shared by all screen files
     ------------------------------------------------------------------------ */
  var acts = (screens.acts = {});      /* data-act="name" buttons */
  var inits = (screens.inits = []);    /* run once after the shell has started */
  screens.act = function (name, node) { if (acts[name]) acts[name](node); };
  screens.init = function () { inits.forEach(function (fn) { fn(); }); };

  /** Tasks of a project as the current screen state shows them. */
  screens.tasksOf = function (projectId) {
    if (!sh.hasProjects() || sh.st() === "empty" || !sh.inWorkspace(projectId)) return [];
    return mock.tasks.filter(function (k) { return k.projectId === projectId; });
  };

  screens.copy = function (text, what) {
    function done() { sh.say(t("app.msg.copied", { what: what })); }
    function fallback() {
      var area = doc.createElement("textarea");
      area.value = text;
      area.className = "sr-only";
      doc.body.appendChild(area);
      area.select();
      try { doc.execCommand("copy"); } catch (e) { /* nothing more to try */ }
      doc.body.removeChild(area);
      done();
    }
    if (navigator.clipboard && global.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  };

  /** Cards in a container share one Tab stop. The card that has focus, and the
      buttons inside it, are the only ones in the Tab order; arrow keys move
      between cards. opts.onKey(e, card) may handle further keys. */
  screens.cards = function (container, selector, opts) {
    opts = opts || {};
    function all() { return Array.prototype.slice.call(container.querySelectorAll(selector)); }
    function setStop(card) {
      all().forEach(function (c) {
        var on = c === card;
        c.tabIndex = on ? 0 : -1;
        c.querySelectorAll("button, a[href]").forEach(function (b) { b.tabIndex = on ? 0 : -1; });
      });
    }
    var first = container.querySelector(selector + "[data-current]") || all()[0];
    if (first) setStop(first);
    container.setAttribute("data-roving", "");
    container.addEventListener("focusin", function (e) {
      var card = e.target.closest(selector);
      if (card && container.contains(card)) setStop(card);
    });
    container.addEventListener("keydown", function (e) {
      var card = e.target.closest(selector);
      if (!card || e.target !== card) return;
      if (opts.onKey && opts.onKey(e, card) === true) return;
      var list = all();
      var i = list.indexOf(card);
      var next = e.key === "ArrowDown" ? i + 1 : e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? list.length - 1 : -1;
      if (next < 0 || next >= list.length || e.altKey || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      list[next].focus();
    });
    return { setStop: setStop, all: all };
  };

  function agentName(e) {
    var s = e.agentId ? mock.sessionById[e.agentId] : null;
    return s ? s.name : e.agentName || "";
  }
  function segmented(id, labelKey, value, options) {
    return '<div class="segmented" role="radiogroup" aria-label="' + esc(t(labelKey)) + '" data-ui="segmented" id="' + id + '">' +
      options.map(function (o) {
        return '<button type="button" class="segmented__option" role="radio" aria-checked="' + (o[0] === value ? "true" : "false") + '" data-value="' + o[0] + '" data-fk="' + id + ":" + o[0] + '">' + esc(t(o[1])) + "</button>";
      }).join("") + "</div>";
  }
  function notice(html, role) {
    return '<p class="pane__notice"' + (role ? ' role="' + role + '"' : "") + ">" + html + "</p>";
  }
  function osName() { return t("app.os." + Talos.settings.get("platform")); }

  /* ------------------------------------------------------------------------
     Panel 1: Projects
     ------------------------------------------------------------------------ */
  var GROUPS = [["focused", "app.p1.focused"], ["bg", "app.p1.background"], ["inactive", "app.p1.inactive"]];
  var PARTIAL_KNOWN = 8;   /* Partial: projects past this index have not reported their counts yet */

  function projectRow(p, index) {
    var denied = sh.folderDenied(p.id);
    var on = p.id === sh.focusedId();
    var ptys = sh.sessionsOf(p.id).length;
    var tasks = screens.tasksOf(p.id);
    var done = tasks.filter(function (k) { return k.column === "done"; }).length;
    var unknown = sh.st() === "partial" && index >= PARTIAL_KNOWN;
    return '<div class="list__item plist__item' + (p.status === "inactive" ? " plist__item--inactive" : "") + '" role="option" data-value="' + p.id + '" data-fk="proj:' + p.id + '" aria-selected="' + (on ? "true" : "false") + '"' + (on ? ' aria-current="true"' : "") + ">" +
      icon(denied ? "lock" : "project") +
      '<span class="list__text"><span class="plist__top"><span class="list__title" data-no-l10n>' + esc(p.name) + "</span>" +
      (unknown ? '<span class="list__meta" role="img" aria-label="' + esc(t("app.p1.countsPending")) + '">\u2013</span>' : sh.signalsHtml(sh.counts(p.id))) + "</span>" +
      (denied
        ? '<span class="list__sub">' + esc(t("app.session.noAccess")) + "</span>"
        : '<span class="list__sub"><span data-no-l10n>' + esc(p.branch) + "</span>" + (ptys ? " \u00b7 " + esc(t("app.p1.ptys", { count: ptys })) : "") + "</span>") +
      (tasks.length && !denied
        ? '<span class="progress progress--success plist__progress" role="img" aria-label="' + esc(t("app.p1.tasks", { done: done, total: tasks.length })) + '" style="--value:' + Math.round((done / tasks.length) * 100) + '"><span class="progress__bar"></span></span>'
        : "") + "</span></div>";
  }

  screens.p1 = function (body) {
    var list = sh.projects();
    sh.setCount(sh.PANELS.p1.count, list.length);
    if (sh.st() === "loading") { body.innerHTML = sh.skeletonRows(6, "app.loading.projects"); return; }
    if (!list.length) {
      body.innerHTML = sh.emptyHtml({ icon: "project", title: t("app.empty.firstRun.title"), desc: t("app.empty.firstRun.desc"), actions: sh.cmdButton("add-project", "btn--primary") });
      return;
    }
    var html = '<div class="list plist" role="listbox" aria-labelledby="panel-1-title">';
    GROUPS.forEach(function (g) {
      var rows = list.filter(function (p) { return p.status === g[0]; });
      if (!rows.length) return;
      html += '<div role="group" aria-label="' + esc(t(g[1])) + '"><div class="plist__group caps" role="presentation">' + esc(t(g[1])) + "</div>" +
        rows.map(function (p) { return projectRow(p, list.indexOf(p)); }).join("") + "</div>";
    });
    body.innerHTML = html + "</div>";
    ui.listbox(body.firstElementChild, { onSelect: function (o) { sh.focusProject(o.getAttribute("data-value")); } });
  };

  /* ------------------------------------------------------------------------
     Panel 2: Agents & PTYs
     ------------------------------------------------------------------------ */
  var p2 = { scope: "current", open: {} };

  function sessionSub(s) {
    if (sh.shownStatus(s) === "starting") return esc(t("app.pane.starting", { driver: mock.driverLabel[s.driver] }));
    if (sh.waitingForNetwork(s)) return esc(t("app.session.waitingNetwork"));
    return '<span data-no-l10n>' + esc(mock.driverLabel[s.driver]) + " \u00b7 " + esc(s.worktree) + "</span>";
  }

  function sessionItem(s, kids) {
    var kind = sh.shownStatus(s);
    var pane = sh.visiblePanes().indexOf(s.id);
    var open = p2.open[s.id] !== false;
    return '<li class="tree__item" role="treeitem"' + (kids.length ? ' aria-expanded="' + (open ? "true" : "false") + '"' : "") + ' data-value="' + s.id + '" data-fk="sess:' + s.id + '" aria-selected="' + (s.id === sh.focusedPaneId() ? "true" : "false") + '">' +
      '<div class="tree__row stree__row"><span class="tree__twisty">' + (kids.length ? icon("chevron-right", { size: "sm" }) : "") + "</span>" + glyph(kind, t("status." + kind)) +
      '<span class="stree__text"><span class="tree__label" data-no-l10n>' + esc(s.name) + '</span><span class="list__sub">' + sessionSub(s) + "</span></span>" +
      (pane >= 0 ? '<span class="badge badge--solid badge--count" data-no-l10n><span class="sr-only">' + esc(t("app.pane.number")) + " </span>" + (pane + 1) + "</span>" : "") +
      (s.streaming && kind === "running" && !sh.waitingForNetwork(s) ? '<span class="live" role="img" aria-label="' + esc(t("status.live")) + '"></span>' : "") +
      '<span class="tree__meta" data-no-l10n>' + esc(s.tty) + "</span></div>" +
      (kids.length ? '<ul class="tree__group" role="group">' + kids.map(function (k) { return sessionItem(k, []); }).join("") + "</ul>" : "") + "</li>";
  }
  function sessionTree(list) {
    return list.filter(function (s) { return !s.parentId || list.indexOf(mock.sessionById[s.parentId]) < 0; })
      .map(function (s) { return sessionItem(s, list.filter(function (k) { return k.parentId === s.id; })); }).join("");
  }

  /** Show Panel 2 with the given filter and put focus on the first running session. */
  screens.focusRunning = function (scope) {
    p2.scope = scope;
    sh.revealPanel("p2");
    screens.p2(sh.PANELS.p2.body);
    var items = Array.prototype.slice.call(sh.PANELS.p2.body.querySelectorAll('[role="treeitem"]'));
    var hit = items.filter(function (n) { var s = mock.sessionById[n.getAttribute("data-value")]; return s && sh.shownStatus(s) === "running"; })[0];
    if (!hit) { sh.say(t("app.scope.noneRunning")); return; }
    var parent = hit.parentElement.closest('[role="treeitem"]');
    while (parent) { parent.setAttribute("aria-expanded", "true"); parent = parent.parentElement.closest('[role="treeitem"]'); }
    items.forEach(function (n) { n.tabIndex = n === hit ? 0 : -1; });
    hit.focus();
  };

  screens.p2 = function (body) {
    var p = sh.focusedProject();
    var state = sh.st();
    var all = p2.scope === "all";
    var groups = !p ? [] : (all ? sh.projects() : [p]).map(function (x) { return { project: x, list: sh.sessionsOf(x.id) }; }).filter(function (g) { return g.list.length || g.project === p; });
    var total = groups.reduce(function (n, g) { return n + g.list.length; }, 0);
    sh.setCount(sh.PANELS.p2.count, total);

    if (state === "loading") { body.innerHTML = sh.skeletonRows(4, "app.loading.sessions"); return; }
    if (!p) { body.innerHTML = sh.emptyHtml({ icon: "agent", title: t("app.empty.noSessionsYet.title"), desc: t("app.empty.noSessionsYet.desc") }); return; }

    var bar = '<div class="panel__bar">' + segmented("p2-scope", "app.p2.filter", p2.scope, [["current", "app.filter.current"], ["all", "app.filter.all"]]) + "</div>";
    var html;
    if (!total && sh.folderDenied(p.id)) {
      html = sh.emptyHtml({ icon: "lock", variant: "warning", title: t("app.session.noAccess"), desc: t("app.empty.denied.desc", { os: osName(), path: p.cwd }) });
    } else if (!total) {
      html = sh.emptyHtml({ icon: "agent", title: t("app.empty.noSessions.title"), desc: t("app.empty.noSessions.desc"), actions: sh.cmdButton("spawn-agent", "btn--primary") + sh.cmdButton("new-terminal") });
    } else {
      html = '<ul class="tree stree" role="tree" aria-labelledby="panel-2-title">';
      groups.forEach(function (g) {
        if (!all) { html += sessionTree(g.list); return; }
        var open = p2.open[g.project.id] === undefined ? g.project === p : p2.open[g.project.id];
        html += '<li class="tree__item" role="treeitem" aria-expanded="' + (open ? "true" : "false") + '" data-value="' + g.project.id + '" data-fk="tproj:' + g.project.id + '" aria-selected="false">' +
          '<div class="tree__row"><span class="tree__twisty">' + icon("chevron-right", { size: "sm" }) + "</span>" + icon(sh.folderDenied(g.project.id) ? "lock" : "project") +
          '<span class="tree__label" data-no-l10n>' + esc(g.project.name) + '</span><span class="tree__meta" data-no-l10n>' + g.list.length + "</span></div>" +
          '<ul class="tree__group" role="group">' + sessionTree(g.list) + "</ul></li>";
      });
      html += "</ul>";
      var more = sh.sessionsOf(p.id).filter(function (s) { return sh.shownStatus(s) === "starting"; }).length;
      if (state === "partial" && more) html += notice('<span class="spinner spinner--sm" aria-hidden="true"></span>' + esc(t("app.partial.more", { count: more })), "status");
    }
    body.innerHTML = bar + html;
    ui.init(body);
    body.querySelector("#p2-scope").addEventListener("change", function (e) {
      p2.scope = e.detail.value;
      sh.keepFocus(function () { screens.p2(body); });
    });
    var tree = body.querySelector('[role="tree"]');
    if (!tree) return;
    ui.tree(tree, {
      onSelect: function (item) { var id = item.getAttribute("data-value"); if (mock.sessionById[id]) sh.openPane(id); },
      onActivate: function (item) { var id = item.getAttribute("data-value"); if (mock.projectById[id]) sh.focusProject(id); }
    });
    tree.addEventListener("toggle", function (e) { p2.open[e.detail.item.getAttribute("data-value")] = e.detail.expanded; });
  };

  /* ------------------------------------------------------------------------
     Panel 3: Event Bus
     A virtualized listbox: only the visible rows exist in the DOM. Keyboard
     focus stays on the list; the active row is aria-activedescendant.
     ------------------------------------------------------------------------ */
  var p3 = { query: "", scope: "current", mode: "", rows: [], active: 0, fresh: 0, frame: 0 };
  var PARTIAL_EVENTS = 40;
  var eventSeq = 0;

  function eventRows() {
    if (!sh.hasProjects() || sh.st() === "empty") return [];
    var rows = mock.events.filter(eventMatches);
    return sh.st() === "partial" ? rows.slice(0, PARTIAL_EVENTS) : rows;
  }
  function eventMatches(e) {
    var q = p3.query.trim().toLowerCase();
    if (!sh.hasProjects() || sh.st() === "empty") return false;
    if (p3.scope === "all" ? !sh.inWorkspace(e.projectId) : e.projectId !== sh.focusedId()) return false;
    return !q || (e.message + " " + agentName(e) + " " + mock.projectById[e.projectId].name).toLowerCase().indexOf(q) >= 0;
  }

  function eventHtml(e, i, total) {
    var p = mock.projectById[e.projectId];
    var who = agentName(e);
    return '<div class="event" role="option" id="ev-' + e.id + '" data-index="' + i + '" aria-selected="' + (i === p3.active ? "true" : "false") + '" aria-posinset="' + (i + 1) + '" aria-setsize="' + total + '" style="--i:' + i + '">' +
      '<span class="event__time" data-no-l10n>' + esc(i18n.formatTime(new Date(e.timestamp))) + "</span>" +
      '<span class="event__text"><span class="event__who truncate" data-no-l10n>' + esc((p3.scope === "all" ? p.name + (who ? " \u00b7 " : "") : "") + who) + "</span>" +
      '<span class="event__msg" data-no-l10n title="' + esc(e.message) + '">' + esc(e.message) + "</span></span></div>";
  }

  function drawEvents() {
    var list = doc.getElementById("p3-list");
    if (!list) return;
    var rows = p3.rows;
    var rowH = px("--event-row-h");
    var spacer = list.firstElementChild;
    var first = Math.max(0, Math.floor(list.scrollTop / rowH) - 6);
    var last = Math.min(rows.length, Math.ceil((list.scrollTop + list.clientHeight) / rowH) + 6);
    var html = "";
    for (var i = first; i < last; i++) html += eventHtml(rows[i], i, rows.length);
    spacer.style.setProperty("--n", rows.length);
    spacer.innerHTML = html;
    if (rows[p3.active]) list.setAttribute("aria-activedescendant", "ev-" + rows[p3.active].id);
    else list.removeAttribute("aria-activedescendant");
  }

  function setActive(i, reveal) {
    var list = doc.getElementById("p3-list");
    if (!list || !p3.rows.length) return;
    p3.active = Math.max(0, Math.min(p3.rows.length - 1, i));
    if (reveal) {
      var rowH = px("--event-row-h");
      var top = p3.active * rowH;
      if (top < list.scrollTop) list.scrollTop = top;
      else if (top + rowH > list.scrollTop + list.clientHeight) list.scrollTop = top + rowH - list.clientHeight;
    }
    drawEvents();
  }

  function openEvent(e) {
    if (!e) return;
    if (e.agentId && mock.sessionById[e.agentId]) sh.openPane(e.agentId);
    else sh.focusProject(e.projectId);
  }
  function eventMenu(e) {
    var has = !!(e.agentId && mock.sessionById[e.agentId]);
    return [
      { label: t("app.p3.openPane"), disabled: !has, shortcut: "key:open", onSelect: function () { openEvent(e); } },
      { label: t("app.p3.copyMessage"), onSelect: function () { screens.copy(e.message, t("app.p3.message")); } },
      { label: t("app.p3.copyLink"), disabled: !has, onSelect: function () { screens.copy("talos://session/" + e.agentId, t("app.p3.link")); } }
    ];
  }

  function refreshEvents() {
    var body = sh.PANELS.p3.body;
    var list = doc.getElementById("p3-list");
    if (!list) return;
    p3.rows = eventRows();
    if (p3.active >= p3.rows.length) p3.active = Math.max(0, p3.rows.length - 1);
    var none = !p3.rows.length;
    var empty = body.querySelector(".p3__empty");
    list.parentNode.hidden = none;
    empty.hidden = !none;
    if (none) {
      empty.innerHTML = p3.query.trim()
        ? sh.emptyHtml({ icon: "search", title: t("app.p3.noMatch", { query: p3.query.trim() }), desc: t("app.p3.noMatchDesc"), actions: '<button type="button" class="btn btn--sm" data-act="p3-clear" data-fk="p3:clear">' + esc(t("app.p3.clear")) + "</button>" })
        : sh.emptyHtml({ icon: "zap", title: t("app.empty.noEvents.title"), desc: t("app.empty.noEvents.desc") });
    }
    var foot = body.querySelector(".p3__foot");
    foot.hidden = !(sh.st() === "partial" && !none);
    var paused = body.querySelector(".p3__paused");
    paused.hidden = sh.st() !== "error";
    showPill();
    drawEvents();
  }
  function showPill() {
    var pill = doc.getElementById("p3-pill");
    if (!pill) return;
    pill.hidden = !p3.fresh;
    pill.textContent = t("app.p3.fresh", { count: p3.fresh });
  }

  function buildEvents(body) {
    body.classList.add("panel__body--fill");
    body.innerHTML =
      '<div class="panel__bar"><label class="input-wrap input-wrap--sm grow">' + icon("search", { size: "sm" }) +
      '<input class="input" id="p3-filter" type="text" data-fk="p3:filter" spellcheck="false" autocomplete="off" placeholder="' + esc(t("app.p3.filter")) + '" aria-label="' + esc(t("app.p3.filter")) + '" value="' + esc(p3.query) + '"></label>' +
      segmented("p3-scope", "app.p3.scope", p3.scope, [["current", "app.filter.current"], ["all", "app.filter.all"]]) + "</div>" +
      '<p class="pane__notice p3__paused" hidden>' + icon("plug", { size: "sm" }) + "<span>" + esc(t("app.p3.paused")) + "</span></p>" +
      '<div class="p3__wrap"><div class="vlist" id="p3-list" role="listbox" tabindex="0" data-fk="p3:list" data-primary aria-label="' + esc(t("app.panel.p3")) + '"><div class="vlist__spacer"></div></div>' +
      '<button type="button" class="btn btn--sm btn--primary p3__pill" id="p3-pill" data-fk="p3:pill" hidden></button></div>' +
      '<p class="pane__notice p3__foot" role="status" hidden><span class="spinner spinner--sm" aria-hidden="true"></span><span>' + esc(t("app.p3.earlier")) + "</span></p>" +
      '<div class="p3__empty" hidden></div>';
    ui.init(body);
    var list = body.querySelector("#p3-list");
    var filter = body.querySelector("#p3-filter");

    filter.addEventListener("input", function () {
      p3.query = filter.value;
      p3.active = 0;
      p3.fresh = 0;
      list.scrollTop = 0;
      refreshEvents();
      ui.announce(t("palette.results", { count: p3.rows.length }));
    });
    filter.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && filter.value) { e.preventDefault(); filter.value = ""; filter.dispatchEvent(new Event("input")); }
    });
    body.querySelector("#p3-scope").addEventListener("change", function (e) {
      p3.scope = e.detail.value;
      p3.active = 0;
      p3.fresh = 0;
      list.scrollTop = 0;
      refreshEvents();
    });
    list.addEventListener("scroll", function () {
      if (list.scrollTop < 4 && p3.fresh) { p3.fresh = 0; showPill(); }
      if (!p3.frame) p3.frame = requestAnimationFrame(function () { p3.frame = 0; drawEvents(); });
    });
    list.addEventListener("click", function (e) {
      var row = e.target.closest(".event");
      if (!row) return;
      setActive(+row.getAttribute("data-index"));
      openEvent(p3.rows[p3.active]);
    });
    list.addEventListener("keydown", function (e) {
      var page = Math.max(1, Math.floor(list.clientHeight / px("--event-row-h")) - 1);
      var next = e.key === "ArrowDown" ? p3.active + 1 : e.key === "ArrowUp" ? p3.active - 1 : e.key === "Home" ? 0 : e.key === "End" ? p3.rows.length - 1 :
        e.key === "PageDown" ? p3.active + page : e.key === "PageUp" ? p3.active - page : null;
      if (next !== null && !e.altKey && !e.metaKey && !e.ctrlKey) { e.preventDefault(); setActive(next, true); return; }
      if (e.key === "Enter" && !e.ctrlKey && !e.metaKey) { e.preventDefault(); openEvent(p3.rows[p3.active]); }
    });
    ui.contextMenu(list, function (e) {
      var row = e.target.closest ? e.target.closest(".event") : null;
      if (row) setActive(+row.getAttribute("data-index"));
      return p3.rows[p3.active] ? eventMenu(p3.rows[p3.active]) : null;
    });
    body.querySelector("#p3-pill").addEventListener("click", function () {
      p3.fresh = 0;
      list.scrollTop = 0;
      p3.active = 0;
      refreshEvents();
      list.focus();
    });
    if ("ResizeObserver" in global) new ResizeObserver(drawEvents).observe(list);
  }
  acts["p3-clear"] = function () {
    var filter = doc.getElementById("p3-filter");
    filter.value = "";
    filter.dispatchEvent(new Event("input"));
    filter.focus();
  };

  screens.p3 = function (body) {
    var mode = sh.st() === "loading" ? "loading" : "list";
    if (mode === "loading") {
      body.classList.remove("panel__body--fill");
      body.innerHTML = sh.skeletonRows(5, "app.loading.events");
      p3.mode = mode;
      return;
    }
    /* Built once, then only the rows change, so typing in the filter is never interrupted. */
    if (p3.mode !== "list" || !doc.getElementById("p3-list")) buildEvents(body);
    p3.mode = mode;
    refreshEvents();
  };

  /** New event at the top. While the list is scrolled away from the top it keeps
      its place and a "new events" button appears instead. */
  screens.addEvent = function (projectId, agentId, message) {
    var s = agentId ? mock.sessionById[agentId] : null;
    var e = { id: "x" + ++eventSeq, timestamp: Date.now(), projectId: projectId, agentId: agentId || null, agentName: s ? s.name : "", message: message };
    mock.events.unshift(e);
    var list = doc.getElementById("p3-list");
    if (!list || p3.mode !== "list" || !eventMatches(e)) return;
    var wasEmpty = !p3.rows.length;
    p3.rows.unshift(e);
    if (list.scrollTop >= 4) {
      p3.fresh++;
      p3.active++;
      list.scrollTop += px("--event-row-h");
    }
    showPill();
    if (wasEmpty) { refreshEvents(); return; }
    /* A burst of events is drawn once per frame, not once per event. */
    if (!p3.frame) p3.frame = requestAnimationFrame(function () { p3.frame = 0; drawEvents(); });
  };

  /* A little life: every few seconds a running agent reports something, and
     its token and context numbers move. Paused while the core is unreachable. */
  var TICK_MESSAGES = ["edited 2 files", "finished: 12 passed, 0 failed", "read 4 files", "spawned a subagent", "network request retried (attempt 2)"];
  var tickTimer = 0;
  var tickSeq = 0;
  screens.tick = function () {
    var state = sh.st();
    if (state === "loading" || state === "error" || state === "empty" || !sh.hasProjects()) return;
    var running = mock.sessions.filter(function (s) { return s.status === "running" && sh.inWorkspace(s.projectId) && !sh.waitingForNetwork(s); });
    if (!running.length) return;
    var s = running[tickSeq % running.length];
    s.tokensNum += 380 + (tickSeq % 5) * 140;
    s.ctxPct = Math.min(99, s.ctxPct + 1);
    var msg = tickSeq % 4 === 3 ? "context at " + s.ctxPct + "%" : TICK_MESSAGES[tickSeq % TICK_MESSAGES.length];
    tickSeq++;
    screens.addEvent(s.projectId, s.id, msg);
    updateTelemetry(s);
  };
  screens.stopTicker = function () { clearInterval(tickTimer); tickTimer = 0; };
  screens.startTicker = function () { if (!tickTimer) tickTimer = setInterval(screens.tick, 7000); };

  /* ------------------------------------------------------------------------
     Panel 4: Approvals & Rig telemetry
     ------------------------------------------------------------------------ */
  function ctxVariant(pct) { return pct >= 90 ? "danger" : pct >= 75 ? "warning" : "neutral"; }
  function ctxWarning(pct) { return pct >= 90 ? t("app.p4.ctxFull", { pct: i18n.formatPercent(pct / 100) }) : pct >= 75 ? t("app.p4.ctxHigh", { pct: i18n.formatPercent(pct / 100) }) : ""; }

  function approvalCard(a, i, total) {
    var s = mock.sessionById[a.agentId];
    var p = mock.projectById[a.projectId];
    var blocked = !sh.coreOk() || sh.waitingForNetwork(s);
    var why = !sh.coreOk() ? "" : sh.waitingForNetwork(s) ? '<p class="approval__note">' + icon("wifi-off", { size: "sm" }) + esc(t("app.session.waitingNetwork")) + "</p>" : "";
    return '<article class="approval" tabindex="-1" data-approval="' + a.id + '" data-fk="ap:' + a.id + '" data-primary' + (i === 0 ? " data-current" : "") +
      ' aria-label="' + esc(t("app.p4.cardLabel", { agent: a.agentName, project: p.name, n: i + 1, total: total })) + '" aria-describedby="apc-' + a.id + '">' +
      '<div class="approval__head">' + glyph("waiting", t("status.waiting")) + '<span class="approval__agent truncate" data-no-l10n>' + esc(a.agentName) + "</span>" +
      '<span class="approval__meta"><span data-no-l10n>' + esc(p.name) + "</span> \u00b7 " + esc(i18n.formatRelative(new Date(a.createdAt))) + "</span></div>" +
      '<pre class="approval__cmd" id="apc-' + a.id + '" data-no-l10n>' + esc(a.command) + "</pre>" +
      '<p class="approval__target" data-no-l10n>' + esc(p.cwd + "/" + s.worktree) + " \u00b7 " + esc(s.tty) + "</p>" + why +
      '<div class="approval__actions">' +
      '<button type="button" class="btn btn--sm btn--primary" tabindex="-1" data-decide="approved" data-fk="ap:' + a.id + ':y"' + (blocked ? ' aria-disabled="true"' : "") + ">" + esc(t("action.approve")) + "</button>" +
      '<button type="button" class="btn btn--sm" tabindex="-1" data-decide="denied" data-fk="ap:' + a.id + ':n"' + (blocked ? ' aria-disabled="true"' : "") + ">" + esc(t("action.deny")) + "</button>" +
      '<button type="button" class="btn btn--sm btn--ghost" tabindex="-1" data-open-pane="' + a.agentId + '" data-fk="ap:' + a.id + ':o">' + esc(t("cmd.open-pane")) + "</button></div></article>";
  }

  function telemetryRow(s) {
    var pct = s.ctxPct;
    var warn = ctxWarning(pct);
    return '<tr data-tele="' + s.id + '"><th scope="row" class="truncate" data-no-l10n>' + esc(s.name) + "</th>" +
      '<td class="is-num" data-no-l10n data-tele-tokens>' + esc(i18n.formatCompact(s.tokensNum)) + "</td>" +
      '<td><span class="tele__ctx"><span class="progress progress--' + ctxVariant(pct) + ' grow" role="progressbar" aria-label="' + esc(t("app.p4.ctxLabel", { name: s.name })) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" style="--value:' + pct + '"><span class="progress__bar"></span></span>' +
      '<span class="mono num" data-no-l10n data-tele-pct>' + esc(i18n.formatPercent(pct / 100)) + "</span></span>" +
      '<span class="tele__warn" data-tele-warn' + (warn ? "" : " hidden") + ">" + esc(warn) + "</span></td></tr>";
  }
  function updateTelemetry(s) {
    var row = doc.querySelector('[data-tele="' + s.id + '"]');
    if (!row) return;
    var bar = row.querySelector(".progress");
    bar.className = "progress progress--" + ctxVariant(s.ctxPct) + " grow";
    bar.setAttribute("aria-valuenow", s.ctxPct);
    bar.style.setProperty("--value", s.ctxPct);
    row.querySelector("[data-tele-tokens]").textContent = i18n.formatCompact(s.tokensNum);
    row.querySelector("[data-tele-pct]").textContent = i18n.formatPercent(s.ctxPct / 100);
    var warn = row.querySelector("[data-tele-warn]");
    warn.textContent = ctxWarning(s.ctxPct);
    warn.hidden = !warn.textContent;
  }

  /** Optimistic: the decision shows at once; if the core rejects it, it is put back. */
  function decide(a, decision) {
    var s = mock.sessionById[a.agentId];
    var before = { status: s.status, streaming: s.streaming };
    a.status = decision;
    a.decidedAt = Date.now();
    if (s.status === "waiting") { s.status = decision === "approved" ? "running" : "idle"; s.streaming = decision === "approved"; }
    sh.emit(a.projectId, a.agentId, decision === "approved" ? "approval granted" : "approval denied");
    if (sh.takeReject()) {
      setTimeout(function () {
        if (!mock.sessionById[a.agentId]) return;
        a.status = "pending";
        delete a.decidedAt;
        s.status = before.status;
        s.streaming = before.streaming;
        sh.keepFocus(sh.renderAll);
        ui.toast({ variant: "danger", title: t(decision === "approved" ? "app.p4.rejectApprove" : "app.p4.rejectDeny"), description: t("app.p4.rejectDesc", { name: a.agentName }) });
      }, 600);
    }
  }
  function decideAndRender(a, decision, card) {
    var next = card && (card.nextElementSibling && card.nextElementSibling.matches(".approval") ? card.nextElementSibling : card.previousElementSibling);
    var nextId = next && next.matches && next.matches(".approval") ? next.getAttribute("data-approval") : null;
    decide(a, decision);
    sh.renderAll();
    var target = nextId ? sh.PANELS.p4.body.querySelector('[data-approval="' + nextId + '"]') : sh.PANELS.p4.el.querySelector(".panel__toggle");
    if (target) target.focus();
    sh.say(t(decision === "approved" ? "app.p4.approved" : "app.p4.denied", { name: a.agentName }));
  }

  screens.openApproveAll = function () {
    var list = sh.pendingApprovals().filter(function (a) { return !sh.waitingForNetwork(mock.sessionById[a.agentId]); });
    if (!list.length) { sh.say(t("app.msg.noApprovals")); return; }
    var dlg = sh.dialogShell("approve-all", t("app.p4.allTitle", { count: list.length }),
      "<p>" + esc(t("app.p4.allBody")) + '</p><ol class="approve-list">' + list.map(function (a) {
        var s = mock.sessionById[a.agentId];
        var p = mock.projectById[a.projectId];
        return '<li><pre class="approval__cmd" data-no-l10n>' + esc(a.command) + '</pre><span class="approval__target" data-no-l10n>' + esc(a.agentName + " \u00b7 " + p.name + " \u00b7 " + p.cwd + "/" + s.worktree) + "</span></li>";
      }).join("") + "</ol>",
      '<button type="button" class="btn" data-close autofocus>' + esc(t("action.cancel")) + '</button><button type="submit" class="btn btn--danger" value="confirm">' + esc(t("app.p4.allConfirm", { count: list.length })) + "</button>", "dialog--danger");
    ui.openDialog(dlg, {
      removeOnClose: true,
      onClose: function (value) {
        if (value !== "confirm") return;
        list.forEach(function (a) { decide(a, "approved"); });
        sh.renderAll();
        ui.toast({ variant: "success", title: t("app.p4.allDone", { count: list.length }) });
      }
    });
  };

  screens.p4 = function (body) {
    var pending = sh.pendingApprovals();
    var count = sh.PANELS.p4.count;
    sh.setCount(count, pending.length);
    count.setAttribute("aria-label", t("app.approvals.pending", { count: pending.length }));
    if (sh.st() === "loading") { body.innerHTML = sh.skeletonRows(3, "app.loading.approvals"); return; }

    var p = sh.focusedProject();
    var recent = !sh.hasProjects() || sh.st() === "empty" ? [] : mock.approvals.filter(function (a) { return a.status !== "pending" && sh.inWorkspace(a.projectId); })
      .sort(function (a, b) { return (b.decidedAt || b.createdAt) - (a.decidedAt || a.createdAt); }).slice(0, 5);
    var agents = p ? sh.sessionsOf(p.id).filter(function (s) { return s.kind === "harness" && sh.shownStatus(s) !== "starting"; }) : [];

    var html = "";
    if (sh.st() === "error" && pending.length) html += notice(icon("plug", { size: "sm" }) + "<span>" + esc(t("app.p4.paused")) + "</span>");
    if (pending.length) {
      html += '<div class="approvals" id="p4-cards" role="group" aria-label="' + esc(t("app.p4.pendingHeading")) + '">' +
        pending.map(function (a, i) { return approvalCard(a, i, pending.length); }).join("") + "</div>";
      if (pending.length > 1) html += '<div class="panel__bar panel__bar--end">' + sh.cmdButton("approve-all") + "</div>";
    } else {
      html += sh.emptyHtml({ icon: "check-circle", title: t("app.empty.noApprovals.title"), desc: t("app.empty.noApprovals.desc") });
    }
    if (recent.length) {
      html += '<h3 class="panel__subhead caps">' + esc(t("app.p4.recent")) + '</h3><ul class="recent">' + recent.map(function (a) {
        var ok = a.status === "approved";
        return "<li>" + icon(ok ? "check" : "close", { size: "sm" }) + '<span class="truncate grow" data-no-l10n>' + esc(a.agentName) + "</span><span>" +
          esc(t(ok ? "app.p4.wasApproved" : "app.p4.wasDenied", { time: i18n.formatShortTime(new Date(a.decidedAt || a.createdAt)) })) + "</span></li>";
      }).join("") + "</ul>";
    }
    if (agents.length) {
      html += '<h3 class="panel__subhead caps" id="p4-rig">' + esc(t("app.p4.rig")) + '</h3><table class="table tele" aria-labelledby="p4-rig"><thead><tr><th scope="col">' + esc(t("app.p4.agent")) + '</th><th scope="col" class="is-num">' + esc(t("app.p4.tokens")) + '</th><th scope="col">' + esc(t("app.p4.context")) + "</th></tr></thead><tbody>" +
        agents.map(telemetryRow).join("") + "</tbody></table>";
    }
    body.innerHTML = html;

    var cards = body.querySelector("#p4-cards");
    if (!cards) return;
    screens.cards(cards, ".approval", {
      onKey: function (e, card) {
        var a = mock.approvals.filter(function (x) { return x.id === card.getAttribute("data-approval"); })[0];
        var k = e.key.toLowerCase();
        if ((k !== "a" && k !== "d") || e.metaKey || e.ctrlKey || e.altKey) return false;
        e.preventDefault();
        if (card.querySelector("[data-decide][aria-disabled='true']")) { sh.say(t("app.msg.unavailable")); return true; }
        decideAndRender(a, k === "a" ? "approved" : "denied", card);
        return true;
      }
    });
    cards.addEventListener("click", function (e) {
      var card = e.target.closest(".approval");
      if (!card) return;
      var a = mock.approvals.filter(function (x) { return x.id === card.getAttribute("data-approval"); })[0];
      var open = e.target.closest("[data-open-pane]");
      var btn = e.target.closest("[data-decide]");
      if (open) sh.openPane(open.getAttribute("data-open-pane"));
      else if (btn && btn.getAttribute("aria-disabled") !== "true") decideAndRender(a, btn.getAttribute("data-decide"), card);
    });
  };

  inits.push(function () {
    doc.addEventListener("talos:settings-change", function (e) {
      if (e.detail && e.detail.key === "state" && sh.st() === "offline" && sh.focusedId()) screens.addEvent(sh.focusedId(), null, "Network lost. Networked agents paused.");
    });
    screens.startTicker();
  });
})(window);
