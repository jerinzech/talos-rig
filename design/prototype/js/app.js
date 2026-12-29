// SPDX-License-Identifier: Apache-2.0
/* ==========================================================================
   Talos app shell (phase 2)
   --------------------------------------------------------------------------
   Drives index.html: the simulated window, the title bar and menus for each
   platform, the two rails, centre stage, the pane strip, the router bar and
   the status bar. All data is mock data; every action is simulated.

   One command registry feeds the menus, the command palette, context menus
   and keyboard shortcuts, so names and shortcuts cannot disagree.

   Persisted (localStorage, key talos.prototype.session.v1): the layout in
   the MuxLayoutState shape plus window size, focused project and pane, and
   the offline router queue. No session content is stored or logged.

   Contents
     1 Setup and state          7 Stage bar and graph
     2 Data by screen state     8 Pane strip
     3 Commands                 9 Banners and status bar
     4 Menus and title bar     10 Dialogs
     5 Rails and panels        11 Shortcuts, focus, context menus
     6 Panel content           12 Start
   ========================================================================== */
(function (global) {
  "use strict";

  var Talos = global.Talos;
  var doc = document;
  var ui = Talos.ui;
  var keys = Talos.keys;
  var t = Talos.t;
  var mock = Talos.mock;
  var icon = Talos.icon;
  var statusGlyph = Talos.status;
  var settings = Talos.settings;
  var i18n = Talos.i18n;
  var esc = ui.esc;
  var px = ui.cssPx;

  function $(id) { return doc.getElementById(id); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ------------------------------------------------------------------------
     1. Setup and state
     ------------------------------------------------------------------------ */
  var STORE_KEY = "talos.prototype.session.v1";
  var SPLIT_KEYS = { left: "talos.prototype.split.railLeft", right: "talos.prototype.split.railRight", p1: "talos.prototype.split.panel1", p3: "talos.prototype.split.panel3" };
  var DEFAULT_LAYOUT = {
    openPaneIds: [],
    paneWidths: {},
    graphSlimWidth: null,
    panelCollapsed: { p1: false, p2: false, p3: false, p4: false },
    railCollapsed: { left: false, right: false },
    scopeMode: "project",
    windowSize: "default",
    focusedProjectId: "p2",
    focusedPaneId: null,
    graphFocus: false,
    graphZoom: null,          /* session id whose activity the graph column shows */
    routerQueue: []
  };

  var hadSavedLayout = false;
  function loadLayout() {
    var out = clone(DEFAULT_LAYOUT);
    try {
      var raw = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      if (raw && typeof raw === "object") {
        hadSavedLayout = true;
        Object.keys(out).forEach(function (k) {
          if (raw[k] === undefined || raw[k] === null) return;
          if (typeof out[k] === "object" && !Array.isArray(out[k]) && out[k] !== null) Object.keys(raw[k]).forEach(function (j) { out[k][j] = raw[k][j]; });
          else out[k] = raw[k];
        });
      }
    } catch (e) { /* storage unavailable or corrupt: start from defaults */ }
    /* Scope levels were User / Org / Project before workspaces existed. */
    out.scopeMode = { user: "all", org: "workspace" }[out.scopeMode] || out.scopeMode;
    if (["all", "workspace", "project"].indexOf(out.scopeMode) < 0) out.scopeMode = DEFAULT_LAYOUT.scopeMode;
    return out;
  }
  function saveLayout() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(layout)); } catch (e) { /* storage unavailable */ }
  }

  var layout = loadLayout();
  var auto = { left: false, right: false };       /* rails collapsed because the window is narrow */
  var lastAuto = { left: false, right: false };
  var windowState = "open";                        /* open | minimized | closed */
  var sizeBeforeZoom = "default";
  var updateReady = false;
  var updateDismissed = false;
  var crashRecovered = false;
  var crashEnded = [];
  var retry = { running: false, attempt: 0, text: "", timer: 0 };
  var attaching = {};                              /* paneId -> true while its first attach is simulated */
  var jumped = {};                                 /* sessionId -> the action its pane is showing instead of live output */
  var cleared = {};                                /* sessionId -> true after Clear Pane */
  var geom = {};                                   /* paneId -> { cols, rows } */
  var approvalCursor = -1;
  var sessionSeq = 0;
  var msgTimer = 0;
  var syncing = false;

  var el = {
    desktop: $("desktop"), window: $("window"), closed: $("desktop-closed"), titlebar: $("titlebar"), banners: $("banners"),
    workspace: $("workspace"), stage: $("stage"), stageBar: $("stage-bar"), graph: $("graph"), graphSep: $("split-graph"), stripWrap: $("stripwrap"), paneMap: $("panemap"), strip: $("strip"),
    router: $("router"), routerInput: $("router-input"), statusbar: $("statusbar"), winSize: $("win-size")
  };
  var rails = {
    left: { el: $("rail-left"), bar: $("rail-left-bar"), panels: $("rail-left-panels"), sep: $("split-rail-left"), vsep: $("split-left-panels"), first: "p1", second: "p2", cmd: "rail-left" },
    right: { el: $("rail-right"), bar: $("rail-right-bar"), panels: $("rail-right-panels"), sep: $("split-rail-right"), vsep: $("split-right-panels"), first: "p3", second: "p4", cmd: "rail-right" }
  };
  var PANELS = {
    p1: { el: $("panel-1"), body: $("panel-1-body"), count: $("panel-1-count"), icon: "project", n: 1 },
    p2: { el: $("panel-2"), body: $("panel-2-body"), count: $("panel-2-count"), icon: "agent", n: 2 },
    p3: { el: $("panel-3"), body: $("panel-3-body"), count: null, icon: "zap", n: 3 },
    p4: { el: $("panel-4"), body: $("panel-4-body"), count: $("panel-4-count"), icon: "bell", n: 4 }
  };
  var split = {};

  /* Screens (phase 3) register themselves on Talos.screens; the shell calls
     them where content belongs. hook() is a no-op for a missing screen. */
  var screens = (Talos.screens = Talos.screens || {});
  function hook(name) {
    if (typeof screens[name] !== "function") return undefined;
    return screens[name].apply(null, Array.prototype.slice.call(arguments, 1));
  }
  function emit(projectId, agentId, message) { hook("addEvent", projectId, agentId, message); }

  /* Simulate menu: the core rejects the next optimistic change once. */
  var rejectNext = false;
  function takeReject() { var r = rejectNext; rejectNext = false; return r; }

  /* Things a real core would own, kept so the prototype survives a reload:
     board cards, projects the person added, preferences. */
  var DATA_KEY = "talos.prototype.data.v1";
  var data = { tasks: null, projects: [], prefs: {} };
  function saveData() {
    try { localStorage.setItem(DATA_KEY, JSON.stringify(data)); } catch (e) { /* storage unavailable */ }
  }
  function addProjectRecord(p) {
    if (mock.projectById[p.id]) return;
    p.added = true;
    if (!p.workspaceId) p.workspaceId = mock.workspaces[0].id;   /* a project is in exactly one workspace (OQ-05) */
    mock.projects.push(p);
    mock.projectById[p.id] = p;
  }
  function loadData() {
    try {
      var raw = JSON.parse(localStorage.getItem(DATA_KEY) || "null");
      if (raw && typeof raw === "object") Object.keys(data).forEach(function (k) { if (raw[k] !== undefined && raw[k] !== null) data[k] = raw[k]; });
    } catch (e) { /* start from the seeded mock */ }
    if (Array.isArray(data.tasks)) { mock.tasks.length = 0; Array.prototype.push.apply(mock.tasks, data.tasks); }
    data.projects.forEach(function (p) { addProjectRecord(clone(p)); });
  }
  loadData();
  if (!mock.projectById[layout.focusedProjectId]) layout.focusedProjectId = DEFAULT_LAYOUT.focusedProjectId;

  /** Status-bar message. The element is a live region, so it is announced once. */
  function say(message) {
    var node = $("status-msg");
    if (!node || !node.isConnected) { ui.announce(message); return; }
    node.textContent = message;
    clearTimeout(msgTimer);
    msgTimer = setTimeout(function () { if (node.isConnected) node.textContent = ""; }, 6000);
  }

  /** Run fn (which re-renders), then put focus back on the same logical element. */
  function keepFocus(fn) {
    var a = doc.activeElement;
    var inside = a && a !== doc.body && el.window.contains(a);
    var key = inside ? a.getAttribute("data-fk") : null;
    fn();
    if (!inside || (a.isConnected && a.offsetParent !== null)) return;
    var next = key ? el.window.querySelector('[data-fk="' + key + '"]') : null;
    if (next && next.offsetParent !== null) next.focus();
    else el.stage.focus();
  }

  /** One Tab stop inside a re-rendered roving container. */
  function fixStops(container, selector) {
    var items = Array.prototype.slice.call(container.querySelectorAll(selector || "button, select, a[href]"));
    var stop = items.filter(function (n) { return n.getAttribute("aria-disabled") !== "true"; })[0] || items[0];
    items.forEach(function (n) { n.tabIndex = n === stop ? 0 : -1; });
  }

  /* ------------------------------------------------------------------------
     2. Data by screen state
     The Screen state selector in the test toolbar changes what the mock
     "core" returns. Layout state is never rewritten by it.
     ------------------------------------------------------------------------ */
  var STATUS_OF = { running: "running", waiting: "waiting", idle: "idle", error: "error", ghostty: "terminal", starting: "starting" };
  var NETWORKED = { "claude-code": true, "codex-cli": true };
  var PARTIAL_DONE = 2;

  function st() { return settings.get("state"); }
  function isMac() { return settings.get("platform") === "macos"; }
  function coreOk() { return st() !== "error" && st() !== "loading"; }
  /* First run starts with an empty workspace: only projects the person adds
     are listed. Every other state shows the whole mock workspace. */
  function projects() {
    if (st() === "loading") return [];
    return st() === "first-run" ? mock.projects.filter(function (p) { return p.added; }) : mock.projects;
  }
  function hasProjects() { return projects().length > 0; }
  function inWorkspace(projectId) { return st() !== "first-run" || !!(mock.projectById[projectId] && mock.projectById[projectId].added); }
  function focusedProject() {
    var list = projects();
    if (!list.length) return null;
    var p = mock.projectById[layout.focusedProjectId];
    return p && list.indexOf(p) >= 0 ? p : list[0];
  }
  function focusedId() { var p = focusedProject(); return p ? p.id : null; }
  function folderDenied(projectId) { return st() === "denied" && projectId === focusedId(); }

  function sessionsOf(projectId) {
    var s = st();
    if (!hasProjects() || s === "empty" || folderDenied(projectId) || !inWorkspace(projectId)) return [];
    return mock.sessions.filter(function (x) { return x.projectId === projectId; });
  }

  /** Status as shown: the Partial and Offline states override what the mock holds. */
  function shownStatus(s) {
    if (st() === "partial" && s.projectId === focusedId() && sessionsOf(s.projectId).indexOf(s) >= PARTIAL_DONE) return "starting";
    return STATUS_OF[s.status] || "idle";
  }
  function waitingForNetwork(s) { return st() === "offline" && !!NETWORKED[s.driver]; }

  function counts(projectId) {
    var zero = { approvals: 0, running: 0, done: 0 };
    if (!hasProjects() || st() === "empty") return zero;
    if (projectId) return inWorkspace(projectId) ? mock.countsFor(projectId) : zero;
    if (st() !== "first-run") return mock.countsFor(null);
    return projects().reduce(function (sum, p) {
      var c = mock.countsFor(p.id);
      return { approvals: sum.approvals + c.approvals, running: sum.running + c.running, done: sum.done + c.done };
    }, zero);
  }
  /** Counts for a scope level: all projects, the focused project's workspace, or the focused project. */
  function workspaceOf(p) { return p ? mock.workspaces.filter(function (w) { return w.id === p.workspaceId; })[0] || mock.workspaces[0] : null; }
  function scopeCounts(scope) {
    var p = focusedProject();
    if (!p || scope === "all") return counts(null);
    if (scope === "project") return counts(p.id);
    var w = workspaceOf(p);
    return projects().filter(function (x) { return workspaceOf(x) === w; }).reduce(function (sum, x) {
      var c = counts(x.id);
      return { approvals: sum.approvals + c.approvals, running: sum.running + c.running, done: sum.done + c.done };
    }, { approvals: 0, running: 0, done: 0 });
  }

  /** How a project is drawn in the graph: focus (largest), passive (work is
      going on in the background), inactive (nothing is running; smallest). */
  function projectState(p) {
    if (p.id === focusedId()) return "focus";
    return sessionsOf(p.id).some(function (s) { var k = shownStatus(s); return k === "running" || k === "waiting" || k === "starting"; }) ? "passive" : "inactive";
  }

  function pendingApprovals() {
    if (!hasProjects() || st() === "empty") return [];
    return mock.approvals.filter(function (a) { return a.status === "pending" && mock.sessionById[a.agentId] && inWorkspace(a.projectId); })
      .sort(function (a, b) { return a.createdAt - b.createdAt; });
  }

  function paneInfo(id) {
    if (String(id).indexOf("board:") === 0) {
      var p = mock.projectById[id.slice(6)];
      return p ? { id: id, kind: "board", name: t("app.pane.boardTitle", { project: p.name }), project: p, session: null } : null;
    }
    var s = mock.sessionById[id];
    return s ? { id: id, kind: s.kind === "ghostty" ? "terminal" : "harness", name: s.name, project: mock.projectById[s.projectId], session: s } : null;
  }

  /** Panes that can be shown in the current screen state. */
  function visiblePanes() {
    if (!hasProjects()) return [];
    return layout.openPaneIds.filter(function (id) {
      var info = paneInfo(id);
      if (!info || folderDenied(info.project.id) || !inWorkspace(info.project.id)) return false;
      return st() !== "empty" || info.kind === "board";   /* Empty: no sessions, but the board is still there */
    });
  }
  function focusedPaneId() {
    var ids = visiblePanes();
    return ids.indexOf(layout.focusedPaneId) >= 0 ? layout.focusedPaneId : null;
  }
  function isSlim() { return visiblePanes().length > 0 && !layout.graphFocus; }
  /** The agent whose activity the graph column shows. Only while its pane is on screen beside it. */
  function zoomId() {
    var s = layout.graphZoom ? mock.sessionById[layout.graphZoom] : null;
    if (!s || s.kind !== "harness" || s.projectId !== focusedId() || layout.graphFocus || visiblePanes().indexOf(s.id) < 0) return null;
    return s.id;
  }

  function signalsLabel(c) {
    return t("signals.approvals", { count: c.approvals }) + ", " + t("signals.running", { count: c.running }) + ", " + t("signals.done", { count: c.done });
  }
  function signalsHtml(c) {
    function cell(kind, glyph, n) {
      return '<span class="signal signal--' + kind + (n ? "" : " is-zero") + '">' + statusGlyph(glyph) + "<span>" + i18n.formatNumber(n) + "</span></span>";
    }
    return '<span class="signals" role="img" aria-label="' + esc(signalsLabel(c)) + '" data-no-l10n>' +
      cell("attention", "waiting", c.approvals) + cell("running", "running", c.running) + cell("done", "done", c.done) + "</span>";
  }

  /* ------------------------------------------------------------------------
     3. Commands
     cmd(id, { title, key, icon, run, enabled, checked, palette })
       title    string key, or a function returning the label
       key      id in Talos.keys.map; shown in menus, palette and tooltips
       enabled  function; a disabled command is greyed in menus and left out
                of the palette
       checked  function; makes the menu item a checkbox
     ------------------------------------------------------------------------ */
  var commands = {};
  var commandOrder = [];

  function cmd(id, def) {
    def.id = id;
    commands[id] = def;
    commandOrder.push(id);
  }
  function title(c) { return typeof c.title === "function" ? c.title() : t(c.title || "cmd." + c.id); }
  function isEnabled(c) { return !c.enabled || !!c.enabled(); }
  function run(id, arg) {
    var c = commands[id];
    if (!c) return;
    if (!isEnabled(c)) { say(t(c.why || "app.msg.unavailable")); return; }
    c.run(arg);
  }
  /** Menu item for a command. */
  function mi(id, over) {
    var c = commands[id];
    var item = { label: title(c), shortcut: c.key ? "key:" + c.key : undefined, disabled: !isEnabled(c), icon: undefined, onSelect: function () { run(id); } };
    if (c.checked) { item.type = "checkbox"; item.checked = !!c.checked(); }
    if (c.danger) item.danger = true;
    if (over) Object.keys(over).forEach(function (k) { item[k] = over[k]; });
    return item;
  }
  var SEP = { type: "separator" };

  /* --- Undo and redo: layout changes only --------------------------------- */
  var undoStack = [];
  var redoStack = [];

  /** Add one undo step. undoFn and redoFn must each leave the UI rendered. */
  function record(label, undoFn, redoFn, panes) {
    undoStack.push({ label: label, undo: undoFn, redo: redoFn, panes: panes || [] });
    if (undoStack.length > 50) undoStack.shift();
    redoStack.length = 0;
  }

  /** Change the layout inside fn; the change becomes one undo step. */
  function mutate(label, fn) {
    var before = clone(layout);
    var autoBefore = clone(auto);
    fn();
    var after = clone(layout);
    var autoAfter = clone(auto);
    record(label, function () { restoreLayout(before, autoBefore); }, function () { restoreLayout(after, autoAfter); }, before.openPaneIds.concat(after.openPaneIds));
    saveLayout();
    keepFocus(applyLayout);
  }
  function restoreLayout(snapshot, autoSnapshot) {
    var keepWindow = layout.windowSize;
    layout = clone(snapshot);
    layout.windowSize = keepWindow;
    layout.openPaneIds = layout.openPaneIds.filter(function (id) { return !!paneInfo(id); });
    auto.left = autoSnapshot.left;
    auto.right = autoSnapshot.right;
    var want = layout.focusedPaneId;
    var inStage = el.stage.contains(doc.activeElement);
    saveLayout();
    keepFocus(applyLayout);
    /* A pane that undo brought back gets the focus it had. */
    if (inStage && want && !el.stripWrap.hidden && visiblePanes().indexOf(want) >= 0) focusPane(want, true);
  }
  function undo() {
    var step = undoStack.pop();
    if (!step) { say(t("app.msg.nothingUndo")); return; }
    redoStack.push(step);
    step.undo();
    say(t("app.msg.undone", { label: step.label }));
  }
  function redo() {
    var step = redoStack.pop();
    if (!step) { say(t("app.msg.nothingRedo")); return; }
    undoStack.push(step);
    step.redo();
    say(t("app.msg.redone", { label: step.label }));
  }

  /* --- Actions ------------------------------------------------------------ */
  function focusProject(id, quiet) {
    var p = mock.projectById[id];
    if (!p || !hasProjects()) return;
    if (focusedId() !== id) {
      var old = mock.projectById[focusedId()];
      if (old) old.status = mock.sessions.some(function (s) { return s.projectId === old.id; }) ? "bg" : "inactive";
      p.status = "focused";
      layout.focusedProjectId = id;
      layout.graphZoom = null;                     /* Show Activity belongs to the project that was in focus */
      saveLayout();
      renderTitlebar();
      keepFocus(renderAll);
    }
    if (!quiet) say(t("app.msg.focused", { project: p.name }));
  }

  function setFocusedPane(id) {
    if (layout.focusedPaneId === id) return;
    layout.focusedPaneId = id;
    saveLayout();
    el.strip.querySelectorAll(".pane").forEach(function (n) { n.classList.toggle("is-focused", n.getAttribute("data-pane") === id); });
    el.graph.querySelectorAll(".node[data-node]").forEach(function (n) {
      var on = n.getAttribute("data-node") === id;
      n.classList.toggle("is-pane-focused", on);
      if (on) n.setAttribute("aria-current", "true"); else n.removeAttribute("aria-current");
    });
    $("panel-2-body").querySelectorAll('[role="treeitem"]').forEach(function (n) { n.setAttribute("aria-selected", n.getAttribute("data-value") === id ? "true" : "false"); });
    keepFocus(function () { renderStageBar(); renderStatusbar(); });   /* Show Activity follows the focused pane */
  }

  function paneEl(id) { return el.strip.querySelector('.pane[data-pane="' + id + '"]'); }
  function paneTarget(id) {
    var p = paneEl(id);
    return p ? p.querySelector(".pane__term") || p.querySelector('.kcard[tabindex="0"]') || p.querySelector("button") : null;
  }
  function focusPane(id, quiet) {
    var ids = visiblePanes();
    var i = ids.indexOf(id);
    if (i < 0) return;
    if (layout.graphFocus) { layout.graphFocus = false; saveLayout(); applyLayout(); }
    setFocusedPane(id);
    var target = paneTarget(id);
    if (target) {
      paneEl(id).scrollIntoView({ block: "nearest", inline: "nearest" });
      target.focus();
    }
    if (!quiet) say(t("app.msg.paneFocus", { n: i + 1, name: paneInfo(id).name }));
  }

  function openPane(id) {
    var info = paneInfo(id);
    if (!info || !hasProjects()) return;
    if (info.project.id !== focusedId()) focusProject(info.project.id, true);
    if (layout.openPaneIds.indexOf(id) >= 0) { focusPane(id); return; }
    /* A new pane opens to the right of the focused one. */
    var at = layout.openPaneIds.indexOf(focusedPaneId());
    layout.openPaneIds.splice(at < 0 ? layout.openPaneIds.length : at + 1, 0, id);
    layout.focusedPaneId = id;
    layout.graphFocus = false;
    if (info.kind !== "board") attaching[id] = true;
    saveLayout();
    applyLayout();
    focusPane(id, true);
    say(t("app.msg.opened", { name: info.name, n: visiblePanes().indexOf(id) + 1 }));
    if (attaching[id]) {
      setTimeout(function () {
        delete attaching[id];
        if (layout.openPaneIds.indexOf(id) < 0) return;
        var pane = paneEl(id);
        var inside = !!pane && pane.contains(doc.activeElement);
        keepFocus(renderStrip);
        if (inside && paneTarget(id)) paneTarget(id).focus();   /* the terminal exists now: hand it the keys */
      }, 350);
    }
  }

  function detachPane(id, silent) {
    var info = paneInfo(id);
    var i = layout.openPaneIds.indexOf(id);
    if (i < 0) return;
    var label = t("app.undo.detach", { name: info ? info.name : id });
    mutate(label, function () {
      layout.openPaneIds.splice(i, 1);
      if (layout.focusedPaneId === id) layout.focusedPaneId = layout.openPaneIds[Math.min(i, layout.openPaneIds.length - 1)] || null;
      if (layout.graphZoom === id) layout.graphZoom = null;   /* its activity was shown beside this pane */
    });
    var next = focusedPaneId();
    if (next) focusPane(next, true);
    else { var g = graphTarget(); if (g) g.focus(); }
    if (!silent && info) {
      ui.toast({ title: t("app.toast.detached", { name: info.name }), description: t("app.toast.detachedDesc"), action: { label: t("action.undo"), onClick: undo } });
    }
  }

  function movePane(id, delta) { movePaneTo(id, layout.openPaneIds.indexOf(id) + delta); }
  function movePaneTo(id, j) {
    var i = layout.openPaneIds.indexOf(id);
    if (i < 0 || j < 0 || j >= layout.openPaneIds.length || i === j) return;
    var info = paneInfo(id);
    mutate(t("app.undo.move", { name: info.name }), function () {
      layout.openPaneIds.splice(i, 1);
      layout.openPaneIds.splice(j, 0, id);
    });
    focusPane(id, true);
    say(t("app.msg.paneFocus", { n: j + 1, name: info.name }));
  }

  function removeSession(id) {
    var s = mock.sessionById[id];
    if (!s) return;
    mock.sessions.splice(mock.sessions.indexOf(s), 1);
    delete mock.sessionById[id];
    delete mock.actions[id];
    delete jumped[id];
    if (layout.graphZoom === id) layout.graphZoom = null;
    mock.approvals.forEach(function (a) { if (a.agentId === id && a.status === "pending") a.status = "denied"; });
    var i = layout.openPaneIds.indexOf(id);
    if (i >= 0) layout.openPaneIds.splice(i, 1);
    if (layout.focusedPaneId === id) layout.focusedPaneId = layout.openPaneIds[Math.min(Math.max(i, 0), layout.openPaneIds.length - 1)] || null;
    /* An ended session cannot come back, so undo steps that would reopen its pane are dropped. */
    undoStack = undoStack.filter(function (u) { return u.panes.indexOf(id) < 0; });
    redoStack.length = 0;
    saveLayout();
  }

  function endSession(id) {
    var s = mock.sessionById[id];
    if (!s) return;
    var p = mock.projectById[s.projectId];
    ui.confirm({
      title: t("app.end.title", { name: s.name }), body: t("app.end.body"), confirmLabel: t("app.end.confirm"), danger: true,
      detailsHtml: '<p class="mono" data-no-l10n>' + esc(t("app.end.target", { project: p.name, tty: s.tty })) + "</p>"
    }).then(function (ok) {
      if (!ok) return;
      removeSession(id);
      emit(p.id, null, s.name + " ended by user");
      applyLayout();
      var next = focusedPaneId();
      if (next) focusPane(next, true); else { var g = graphTarget(); if (g) g.focus(); }
      ui.toast({ title: t("app.toast.ended", { name: s.name }) });
    });
  }

  function addSession(def) {
    var p = def.projectId ? mock.projectById[def.projectId] : focusedProject();
    var n = mock.sessions.filter(function (x) { return x.projectId === p.id; }).length;
    var s = {
      id: "n" + ++sessionSeq, projectId: p.id, parentId: null, kind: def.kind, name: def.name, driver: def.driver,
      tty: "pts/" + String(70 + sessionSeq), worktree: "wt/main", status: def.status, streaming: false, tokensNum: 0, ctxPct: 0,
      fn: def.kind === "harness" ? def.fn || "executor" : null, hooks: def.kind === "harness",
      transcript: [], shellLog: [], rawPty: "", command: def.command || ""
    };
    mock.sessions.push(s);
    mock.sessionById[s.id] = s;
    if (s.hooks) mock.actions[s.id] = [];
    return s;
  }

  /** Optimistic: the agent appears at once as "starting"; a failed start rolls it back. */
  function spawnAgent(values) {
    var s = addSession({ kind: "harness", name: values.name, driver: values.driver, status: "starting" });
    openPane(s.id);
    setTimeout(function () {
      if (!mock.sessionById[s.id]) return;
      if (values.name.trim().toLowerCase() === "fail") {
        removeSession(s.id);
        if (values.onFailed) values.onFailed();
        keepFocus(applyLayout);
        ui.toast({
          variant: "danger", title: t("app.toast.spawnFail", { name: values.name }), description: t("app.toast.spawnFailDesc"),
          action: { label: t("action.retry"), onClick: function () { openSpawnDialog(values); } }
        });
        return;
      }
      s.status = values.task ? "running" : "idle";
      s.streaming = !!values.task;
      emit(s.projectId, s.id, "started in " + s.worktree);
      keepFocus(renderAll);
      ui.toast({ variant: "success", title: t("app.toast.spawned", { name: s.name }) });
    }, 1200);
    if (values.onStarted) values.onStarted(s);
  }

  function newTerminal(command) {
    var p = focusedProject();
    var n = mock.sessions.filter(function (x) { return x.projectId === p.id && x.kind === "ghostty"; }).length;
    var s = addSession({ kind: "ghostty", name: n ? "zsh " + (n + 1) : "zsh", driver: "ghostty", status: "ghostty", command: typeof command === "string" ? command : "" });
    emit(s.projectId, s.id, "started in " + s.worktree);
    openPane(s.id);
  }

  function restartSession(id) {
    var s = mock.sessionById[id];
    if (!s) return;
    s.status = "starting";
    keepFocus(renderAll);
    setTimeout(function () {
      if (!mock.sessionById[id]) return;
      s.status = "idle";
      emit(s.projectId, s.id, "restarted");
      keepFocus(renderAll);
      ui.toast({ variant: "success", title: t("app.toast.restarted", { name: s.name }) });
    }, 900);
  }

  function interrupt(id) {
    var s = mock.sessionById[id];
    if (!s) return;
    if (s.status === "running") { s.status = "idle"; s.streaming = false; emit(s.projectId, s.id, "paused by user"); keepFocus(renderAll); }
    say(t("app.toast.interrupt", { name: s.name }));
  }

  function nextApproval() {
    var list = pendingApprovals();
    if (!list.length) { say(t("app.msg.noApprovals")); return; }
    approvalCursor = (approvalCursor + 1) % list.length;
    var a = list[approvalCursor];
    openPane(a.agentId);
    say(t("app.msg.approval", { n: approvalCursor + 1, total: list.length, name: a.agentName, project: mock.projectById[a.projectId].name }));
  }

  function togglePanel(key, force) {
    var next = force === undefined ? !layout.panelCollapsed[key] : force;
    if (layout.panelCollapsed[key] === next) return;
    var inside = PANELS[key].body.contains(doc.activeElement);
    mutate(t("app.undo.panel", { name: t("app.panel." + key) }), function () { layout.panelCollapsed[key] = next; });
    if (inside && next) PANELS[key].el.querySelector(".panel__toggle").focus();
  }
  function railCollapsed(side) { return layout.railCollapsed[side] || auto[side]; }
  function toggleRail(side, force) {
    var next = force === undefined ? !railCollapsed(side) : force;
    if (railCollapsed(side) === next) return;
    var inside = rails[side].el.contains(doc.activeElement);
    mutate(t("app.undo.rail", { name: t("cmd.rail-" + side) }), function () {
      auto[side] = false;
      layout.railCollapsed[side] = next;
    });
    if (inside) {
      var target = next ? rails[side].bar.querySelector("button") : panelTarget(rails[side].first);
      if (target) target.focus();
    }
  }
  /** Expand a panel from the collapsed rail bar and move focus into it. */
  function revealPanel(key) {
    var side = key === "p1" || key === "p2" ? "left" : "right";
    mutate(t("app.undo.panel", { name: t("app.panel." + key) }), function () {
      auto[side] = false;
      layout.railCollapsed[side] = false;
      layout.panelCollapsed[key] = false;
    });
    var target = panelTarget(key);
    if (target) target.focus();
  }

  function setWindowSize(size) {
    layout.windowSize = size;
    el.desktop.setAttribute("data-window-size", size);
    if (el.winSize._talosUi) el.winSize._talosUi.value = size;
    saveLayout();
    renderTitlebar();
  }
  function setWindowState(state) {
    windowState = state;
    el.window.hidden = state !== "open";
    el.closed.hidden = state === "open";
    if (state === "open") {
      el.stage.focus();
      say(t("app.status.layoutRestored"));
      return;
    }
    var closed = state === "closed";
    el.closed.innerHTML =
      icon(closed ? "layers" : "minus", { size: "lg", cls: "empty__icon" }) +
      '<h1 class="empty__title">' + esc(t(closed ? "app.window.closed.title" : "app.window.minimized.title")) + "</h1>" +
      '<p class="empty__desc">' + esc(t(closed ? "app.window.closed.desc" : "app.window.minimized.desc")) + "</p>" +
      '<div class="empty__actions"><button type="button" class="btn btn--primary" id="window-restore">' + esc(t(closed ? "app.window.closed.action" : "app.window.minimized.action")) + "</button></div>" +
      (closed ? '<p class="proto-note">' + esc(t("app.window.closed.note")) + "</p>" : "");
    $("window-restore").addEventListener("click", function () { setWindowState("open"); });
    $("window-restore").focus();
  }
  function zoomWindow() {
    if (layout.windowSize === "maximized") setWindowSize(sizeBeforeZoom);
    else { sizeBeforeZoom = layout.windowSize; setWindowSize("maximized"); }
  }

  function resetLayout() {
    mutate(t("cmd.reset-layout"), function () {
      var keep = { windowSize: layout.windowSize, focusedProjectId: layout.focusedProjectId, routerQueue: layout.routerQueue };
      layout = clone(DEFAULT_LAYOUT);
      Object.keys(keep).forEach(function (k) { layout[k] = keep[k]; });
      auto.left = lastAuto.left; auto.right = lastAuto.right;
    });
    Object.keys(SPLIT_KEYS).forEach(function (k) { try { localStorage.removeItem(SPLIT_KEYS[k]); } catch (e) { /* ignore */ } });
    ["left", "right"].forEach(function (side) { if (split[side]) split[side].reset(); });
    ["p1", "p3"].forEach(function (k) { if (split[k]) split[k].reset(); });
    ui.toast({ title: t("app.toast.reset"), action: { label: t("action.undo"), onClick: undo } });
  }

  /* --- Registry ----------------------------------------------------------- */
  function needPane() { return !!focusedPaneId(); }
  function needSessionPane() { var id = focusedPaneId(); return !!id && !!mock.sessionById[id] && coreOk(); }
  function needProject() { return hasProjects() && coreOk() && !folderDenied(focusedId()); }

  cmd("about", { run: openAbout });
  cmd("updates", { run: checkUpdates });
  cmd("settings", { key: "settings", icon: "settings", run: function () { hook("openSettings"); } });
  cmd("quit", { key: "quit", title: function () { return t(isMac() ? "cmd.quit" : "cmd.exit"); }, run: function () { setWindowState("closed"); } });

  cmd("add-project", { icon: "plus", enabled: function () { return st() !== "error"; }, run: function () { hook("openAddProject"); } });
  cmd("spawn-agent", { key: "spawn-agent", icon: "agent", enabled: needProject, why: "app.msg.needProject", run: function () { openSpawnDialog(); } });
  cmd("new-terminal", { key: "new-terminal", icon: "terminal", enabled: needProject, why: "app.msg.needProject", run: newTerminal });
  cmd("detach", { key: "detach", icon: "detach", enabled: needPane, why: "app.msg.needPane", run: function () { detachPane(focusedPaneId()); } });
  cmd("end-session", { icon: "stop", danger: true, enabled: needSessionPane, why: "app.msg.needPane", run: function () { endSession(focusedPaneId()); } });

  cmd("undo", { key: "undo", icon: "undo", enabled: function () { return undoStack.length > 0; }, why: "app.msg.nothingUndo", run: undo });
  cmd("redo", { key: "redo", icon: "redo", enabled: function () { return redoStack.length > 0; }, why: "app.msg.nothingRedo", run: redo });
  cmd("copy", { key: "copy", palette: false, run: function () { say(t("app.msg.system")); } });
  cmd("paste", { key: "paste", palette: false, run: function () { say(t("app.msg.system")); } });
  cmd("clear", { icon: "eraser", enabled: needSessionPane, why: "app.msg.needPane", run: function () {
    var id = focusedPaneId();
    cleared[id] = true;
    keepFocus(renderStrip);
    say(t("app.msg.cleared", { name: paneInfo(id).name }));
  } });

  cmd("palette", { key: "palette", icon: "command", palette: false, run: function () { openPalette(); } });
  cmd("graph-focus", { key: "graph-focus", icon: "graph", enabled: function () { return visiblePanes().length > 0; }, why: "app.msg.noPanes", checked: function () { return layout.graphFocus; }, run: function () {
    layout.graphFocus = !layout.graphFocus;
    saveLayout();
    keepFocus(applyLayout);
    if (layout.graphFocus) { var g = graphTarget(); if (g) g.focus(); }
    else if (focusedPaneId()) focusPane(focusedPaneId(), true);
  } });
  /* Show Activity: the graph column changes level from the project's tree to
     one agent's actions, with that agent's pane beside it. */
  function activityTarget() {
    var a = doc.activeElement;
    var n = a && a.closest ? a.closest("#graph [data-node]") : null;
    var id = n ? n.getAttribute("data-node") : zoomId() || focusedPaneId();
    var s = id ? mock.sessionById[id] : null;
    return s && s.kind === "harness" ? id : null;
  }
  function showActivity(id) {
    var s = mock.sessionById[id];
    if (!s) { say(t("app.msg.noAgent")); return; }
    if (s.kind !== "harness") { say(t("app.msg.terminalNoActivity")); return; }
    if (zoomId() === id) { hideActivity(); return; }
    openPane(id);
    layout.graphZoom = id;
    saveLayout();
    renderStageBar();
    renderGraph("in");
    var target = el.graph.querySelector("#activity-list") || el.graph.querySelector("[data-act='activity-back']");
    if (target) target.focus();
    say(t("app.graph.zoomed", { name: s.name, count: (mock.actions[id] || []).length }));
  }
  function hideActivity() {
    var id = zoomId();
    var p = focusedProject();
    layout.graphZoom = null;
    saveLayout();
    if (!id) return;
    renderStageBar();
    renderGraph("out");
    var node = el.graph.querySelector('[data-node="' + id + '"]') || graphTarget();
    if (node) node.focus();
    if (p) say(t("app.graph.zoomedOut", { project: p.name }));
  }
  cmd("activity", { key: "activity", icon: "activity", checked: function () { return !!zoomId(); }, enabled: function () { return !!activityTarget(); }, why: "app.msg.noAgent", run: function () {
    var id = activityTarget();
    if (id === zoomId()) hideActivity(); else showActivity(id);
  } });
  cmd("rail-left", { key: "rail-left", icon: "sidebar-left", checked: function () { return !railCollapsed("left"); }, run: function () { toggleRail("left"); } });
  cmd("rail-right", { key: "rail-right", icon: "sidebar-right", checked: function () { return !railCollapsed("right"); }, run: function () { toggleRail("right"); } });
  ["p1", "p2", "p3", "p4"].forEach(function (k, i) {
    cmd("panel-" + (i + 1), { key: "panel-n:" + (i + 1), title: function () { return t("app.panel." + k); }, checked: function () { return !layout.panelCollapsed[k]; }, run: function () { togglePanel(k); } });
  });
  cmd("reset-layout", { icon: "refresh", run: resetLayout });

  cmd("board", { key: "board", icon: "board", enabled: needProject, why: "app.msg.needProject", run: function () { openPane("board:" + focusedId()); } });
  cmd("router", { key: "router", icon: "enter", run: function () { el.routerInput.focus(); el.routerInput.select(); } });

  cmd("interrupt", { key: "interrupt", icon: "stop", enabled: needSessionPane, why: "app.msg.needPane", run: function () { interrupt(focusedPaneId()); } });
  cmd("next-approval", { key: "next-approval", icon: "bell", enabled: coreOk, run: nextApproval });
  cmd("approve-all", { enabled: function () { return coreOk() && pendingApprovals().length > 0; }, why: "app.msg.noApprovals", run: function () { hook("openApproveAll"); } });
  cmd("move-left", { icon: "chevron-left", enabled: function () { return visiblePanes().indexOf(focusedPaneId()) > 0; }, why: "app.msg.needPane", run: function () { movePane(focusedPaneId(), -1); } });
  cmd("move-right", { icon: "chevron-right", enabled: function () { var i = visiblePanes().indexOf(focusedPaneId()); return i >= 0 && i < visiblePanes().length - 1; }, why: "app.msg.needPane", run: function () { movePane(focusedPaneId(), 1); } });
  cmd("reset-width", { enabled: needPane, why: "app.msg.needPane", run: function () {
    var id = focusedPaneId();
    delete layout.paneWidths[id];
    saveLayout();
    keepFocus(renderStrip);
  } });

  cmd("minimize", { key: "minimize", run: function () { setWindowState("minimized"); } });
  cmd("zoom", { title: function () { return t(isMac() ? "cmd.zoom" : layout.windowSize === "maximized" ? "app.window.restore" : "app.window.maximize"); }, run: zoomWindow });
  cmd("focus-next", { key: "focus-next", run: function () { moveRegion(1); } });
  cmd("focus-prev", { key: "focus-prev", run: function () { moveRegion(-1); } });
  cmd("shortcuts", { key: "shortcuts", icon: "keyboard", run: openShortcuts });

  /* ------------------------------------------------------------------------
     4. Menus and title bar
     macOS: system menu bar above the window. Windows: MenuBar in the title
     bar row. Linux (GNOME): no menu bar; a primary menu in the header bar.
     ------------------------------------------------------------------------ */
  function settingRadios(key, labelFor) {
    return settings.options[key].map(function (v) {
      return { type: "radio", label: labelFor(v), checked: settings.get(key) === v, onSelect: function () { settings.set(key, v); } };
    });
  }
  function themeItems() { return settingRadios("theme", function (v) { return t("test.theme." + v); }); }
  function densityItems() { return settingRadios("density", function (v) { return t("test.density." + v); }); }
  function scaleItems() { return settingRadios("scale", function (v) { return i18n.formatPercent(+v / 100); }); }
  function scopeItems() {
    return ["all", "workspace", "project"].map(function (v) {
      return { type: "radio", label: t("menu.scope." + v), checked: layout.scopeMode === v, onSelect: function () { layout.scopeMode = v; saveLayout(); renderStatusbar(); keepFocus(renderGraph); } };
    });
  }
  function projectItems() {
    var list = projects().slice(0, 9).map(function (p, i) {
      return { type: "radio", label: p.name, checked: p.id === focusedId(), shortcut: "key:project-n:" + (i + 1), onSelect: function () { focusProject(p.id); } };
    });
    return list.length ? list : [{ label: t("app.status.noProject"), disabled: true }];
  }
  function paneItems() {
    var list = visiblePanes().map(function (id, i) {
      return { type: "radio", label: paneInfo(id).name, checked: id === focusedPaneId(), shortcut: i < 9 ? "key:pane-n:" + (i + 1) : undefined, onSelect: function () { focusPane(id); } };
    });
    return list.length ? list : [{ label: t("app.msg.noPanes"), disabled: true }];
  }

  function menuModel() {
    var mac = isMac();
    function file() {
      var items = [mi("add-project"), SEP, mi("spawn-agent"), mi("new-terminal"), SEP, mi("detach"), mi("end-session")];
      return mac ? items : items.concat([SEP, mi("settings"), SEP, mi("quit")]);
    }
    function help() {
      var items = [mi("shortcuts")];
      return mac ? items : items.concat([SEP, mi("updates"), mi("about")]);
    }
    var menus = [
      { label: t("menu.file"), items: file },
      { label: t("menu.edit"), items: function () { return [mi("undo"), mi("redo"), SEP, mi("copy"), mi("paste"), SEP, mi("clear")]; } },
      { label: t("menu.view"), items: function () {
        return [mi("palette"), SEP, mi("graph-focus"), mi("activity"), mi("rail-left"), mi("rail-right"),
          { label: t("menu.panels"), submenu: [mi("panel-1"), mi("panel-2"), mi("panel-3"), mi("panel-4")] }, SEP,
          { label: t("menu.theme"), submenu: themeItems() }, { label: t("menu.density"), submenu: densityItems() }, { label: t("menu.textSize"), submenu: scaleItems() }, SEP, mi("reset-layout")];
      } },
      { label: t("menu.project"), items: function () {
        return [{ label: t("menu.switchProject"), submenu: projectItems() }, SEP, mi("board"), mi("router"), SEP, { label: t("menu.scope"), submenu: scopeItems() }];
      } },
      { label: t("menu.session"), items: function () {
        return [mi("interrupt"), SEP, mi("next-approval"), mi("approve-all"), SEP,
          { label: t("menu.panes"), submenu: paneItems() }, mi("move-left"), mi("move-right"), mi("reset-width")];
      } },
      { label: t("menu.window"), items: function () { return [mi("minimize"), mi("zoom"), SEP, mi("focus-next"), mi("focus-prev")]; } },
      { label: t("menu.help"), items: help }
    ];
    if (mac) {
      menus.unshift({ label: t("menu.talos"), app: true, items: function () { return [mi("about"), mi("updates"), SEP, mi("settings"), SEP, mi("quit")]; } });
    }
    return menus;
  }
  /* GNOME primary menu: app-level items only. Everything else is in the
     palette, the header bar buttons and context menus. */
  function primaryMenu() { return [mi("settings"), mi("shortcuts"), SEP, mi("updates"), mi("about")]; }

  function railToggle(side) {
    var id = "rail-" + side;
    return '<button type="button" class="btn btn--ghost btn--icon btn--sm" data-cmd="' + id + '" data-fk="tb:' + id + '" aria-pressed="' + (railCollapsed(side) ? "false" : "true") +
      '" aria-label="' + esc(t("cmd." + id)) + '" data-tooltip="' + esc(t("cmd." + id)) + '" data-tooltip-kbd="key:' + id + '">' + icon("sidebar-" + side) + "</button>";
  }
  function winctl(kind, action, label, glyph) {
    return '<button type="button" class="winctl winctl--' + kind + " winctl--" + action + '" data-win="' + action + '" data-fk="win:' + action + '" aria-label="' + esc(label) + '" data-tooltip="' + esc(label) + '">' +
      (glyph ? icon(glyph, { size: "sm" }) : '<span class="winctl__dot"></span>') + "</button>";
  }

  function renderTitlebar() {
    var platform = settings.get("platform");
    var p = focusedProject();
    var maxed = layout.windowSize === "maximized";
    var projectName = p ? '<span class="titlebar__sub" data-no-l10n>' + esc(p.name) + "</span>" : "";
    var search =
      '<button type="button" class="titlebar__search" data-cmd="palette" data-fk="tb:search" aria-label="' + esc(t("app.window.search")) + '">' + icon("search", { size: "sm" }) +
      '<span class="titlebar__search-label">' + esc(t("app.window.search")) + '</span><kbd class="kbd" data-key="palette"></kbd></button>';
    var drag = '<span class="titlebar__drag" data-drag></span>';
    var html;

    if (platform === "macos") {
      html =
        '<div class="titlebar__controls" role="group" aria-label="' + esc(t("app.window.controls")) + '">' +
        winctl("dot", "close", t("app.window.close")) + winctl("dot", "minimize", t("app.window.minimize")) + winctl("dot", "zoom", t("app.window.zoom")) + "</div>" +
        railToggle("left") + '<div class="titlebar__title"><span class="wordmark">Talos</span>' + projectName + "</div>" +
        drag + search + drag + railToggle("right");
    } else if (platform === "windows") {
      html =
        '<div class="titlebar__title">' + Talos.logo("") + '<span class="wordmark">Talos</span></div>' +
        '<div class="menubar" id="menubar-window" aria-label="' + esc(t("app.menubar")) + '"></div>' +
        drag + search + drag + railToggle("left") + railToggle("right") +
        '<div class="titlebar__controls" role="group" aria-label="' + esc(t("app.window.controls")) + '">' +
        winctl("caption", "minimize", t("app.window.minimize"), "minus") +
        winctl("caption", "zoom", t(maxed ? "app.window.restore" : "app.window.maximize"), maxed ? "layers" : "fit") +
        winctl("caption", "close", t("app.window.close"), "close") + "</div>";
    } else {
      html =
        railToggle("left") + drag +
        '<div class="titlebar__title">' + (p ? '<span class="truncate" data-no-l10n>' + esc(p.name) + "</span>" : '<span class="wordmark">Talos</span>') + "</div>" +
        drag +
        '<button type="button" class="btn btn--ghost btn--icon btn--sm" data-cmd="palette" data-fk="tb:search" aria-label="' + esc(t("app.window.search")) + '" data-tooltip="' + esc(t("app.window.search")) + '" data-tooltip-kbd="key:palette">' + icon("search") + "</button>" +
        railToggle("right") +
        '<button type="button" class="btn btn--ghost btn--icon btn--sm" id="primary-menu" data-fk="tb:menu" aria-label="' + esc(t("app.window.mainMenu")) + '" data-tooltip="' + esc(t("app.window.mainMenu")) + '">' + icon("more") + "</button>" +
        '<div class="titlebar__controls" role="group" aria-label="' + esc(t("app.window.controls")) + '">' + winctl("round", "close", t("app.window.close"), "close") + "</div>";
    }

    keepFocus(function () {
      el.titlebar.innerHTML = html;
      keys.hydrate(el.titlebar);
      if (platform === "windows") ui.menubar($("menubar-window"), menuModel());
      if (platform === "linux") ui.menuButton($("primary-menu"), primaryMenu, { placement: "bottom-end" });
    });

    /* The system menu bar above the window exists on macOS only. */
    var sys = $("menubar-system");
    if (platform === "macos") {
      $("deskbar-logo").innerHTML = Talos.logo("");
      ui.menubar(sys, menuModel());
      sys.setAttribute("aria-label", t("app.menubar"));
    } else {
      sys.innerHTML = "";
      $("deskbar-logo").innerHTML = "";
    }
  }

  /* ------------------------------------------------------------------------
     5. Rails and panels
     Panels never move. A panel collapses to its header; a rail collapses to
     a 40px bar. Below 1360px the right rail collapses by itself, below
     1200px both do. Expanding one by hand wins until the window crosses a
     threshold again.
     ------------------------------------------------------------------------ */
  function railMax(side) {
    var other = rails[side === "left" ? "right" : "left"].el.getBoundingClientRect().width;
    return Math.min(px("--rail-max-w"), el.workspace.getBoundingClientRect().width - other - px("--stage-min-w"));
  }

  function initSplitters() {
    split.left = ui.splitter(rails.left.sep, {
      target: rails.left.el, axis: "x", edge: "start", min: px("--rail-min-w"), max: function () { return railMax("left"); },
      initial: px("--rail-left-w"), name: t("app.split.railLeft"), storageKey: SPLIT_KEYS.left
    });
    split.right = ui.splitter(rails.right.sep, {
      target: rails.right.el, axis: "x", edge: "end", min: px("--rail-min-w"), max: function () { return railMax("right"); },
      initial: px("--rail-right-w"), name: t("app.split.railRight"), storageKey: SPLIT_KEYS.right
    });
    split.graph = ui.splitter(el.graphSep, {
      target: el.graph, axis: "x", edge: "start", min: px("--graph-slim-min-w"), max: px("--graph-slim-max-w"),
      initial: px("--graph-slim-w"), name: t("app.split.graph"),
      onResize: function (w) { layout.graphSlimWidth = w; saveLayout(); }
    });
  }

  /** The splitter between a rail's two panels is created the first time both are visible. */
  function ensurePanelSplit(side) {
    var rail = rails[side];
    var key = rail.first;
    if (split[key] || !rail.panels.clientHeight) return;
    var header = px("--panel-header-h");
    split[key] = ui.splitter(rail.vsep, {
      target: PANELS[key].el, axis: "y", edge: "start", min: px("--rail-panel-min-h"),
      max: function () { return rail.panels.clientHeight - px("--rail-panel-min-h") - header; },
      initial: Math.round(rail.panels.clientHeight * 0.46), name: t("app.split." + key), storageKey: SPLIT_KEYS[key]
    });
  }

  function clearSize(node) {
    node.style.flex = "";
    node.style.width = "";
    node.style.height = "";
  }

  function syncRails() {
    syncing = true;
    Object.keys(PANELS).forEach(function (k) {
      var want = !layout.panelCollapsed[k];
      if (PANELS[k].el.classList.contains("is-collapsed") === want) ui.setPanelExpanded(PANELS[k].el, want);
    });
    syncing = false;

    ["left", "right"].forEach(function (side) {
      var rail = rails[side];
      var collapsed = railCollapsed(side);
      rail.el.classList.toggle("is-collapsed", collapsed);
      rail.panels.hidden = collapsed;
      rail.bar.hidden = !collapsed;
      rail.sep.hidden = collapsed;
      if (collapsed) clearSize(rail.el); else split[side].refresh();

      var a = layout.panelCollapsed[rail.first];
      var b = layout.panelCollapsed[rail.second];
      var both = !a && !b;
      if (both) rail.panels.removeAttribute("data-fill"); else rail.panels.setAttribute("data-fill", a && b ? "none" : a ? "second" : "first");
      rail.vsep.hidden = !both;
      if (!collapsed && both) { ensurePanelSplit(side); if (split[rail.first]) split[rail.first].refresh(); }
      else clearSize(PANELS[rail.first].el);
      renderRailBar(side);
    });
    el.titlebar.querySelectorAll("[data-cmd^='rail-']").forEach(function (b) {
      b.setAttribute("aria-pressed", railCollapsed(b.getAttribute("data-cmd").slice(5)) ? "false" : "true");
    });
  }

  function renderRailBar(side) {
    var rail = rails[side];
    var pending = pendingApprovals().length;
    rail.bar.innerHTML =
      '<button type="button" class="btn btn--ghost btn--icon btn--sm" data-cmd="' + rail.cmd + '" data-fk="bar:' + side + '" aria-label="' + esc(t("app.rail.expand")) + '" data-tooltip="' + esc(t("app.rail.expand")) + '" data-tooltip-kbd="key:' + rail.cmd + '">' + icon("sidebar-" + side) + "</button>" +
      [rail.first, rail.second].map(function (k) {
        var label = t("app.panel." + k) + (k === "p4" && pending ? ", " + t("app.approvals.pending", { count: pending }) : "");
        return '<span class="rail__bar-item"><button type="button" class="btn btn--ghost btn--icon btn--sm" data-reveal="' + k + '" data-fk="bar:' + k + '" aria-label="' + esc(label) + '" data-tooltip="' + esc(t("app.panel." + k)) + '" data-tooltip-kbd="key:panel-n:' + PANELS[k].n + '">' + icon(PANELS[k].icon) + "</button>" +
          (k === "p4" && pending ? '<span class="badge badge--danger badge--count rail__badge" aria-hidden="true" data-no-l10n>' + i18n.formatNumber(pending) + "</span>" : "") + "</span>";
      }).join("");
    fixStops(rail.bar, "button");
  }

  function recomputeAuto() {
    var w = el.window.getBoundingClientRect().width;
    if (!w) return;
    var next = { left: w < px("--rail-auto-both-below"), right: w < px("--rail-auto-right-below") };
    if (next.left === lastAuto.left && next.right === lastAuto.right) return;
    lastAuto = next;
    auto.left = next.left;
    auto.right = next.right;
    keepFocus(syncRails);
  }

  /* ------------------------------------------------------------------------
     6. Panel content
     Panel 1 and Panel 2 are real lists. Panels 3 and 4 are frames in this
     phase; their content is built with the screens in phase 3.
     ------------------------------------------------------------------------ */
  function skeletonRows(n, labelKey) {
    var widths = [38, 52, 30, 46, 34, 58];
    var html = '<div role="status" aria-label="' + esc(t(labelKey)) + '">';
    for (var i = 0; i < n; i++) {
      html += '<div class="skeleton-row"><span class="skeleton skeleton--circle"></span><span class="skeleton" style="--w:' + widths[i % widths.length] + '%"></span><span class="grow"></span><span class="skeleton" style="--w:12%"></span></div>';
    }
    return html + "</div>";
  }
  function emptyHtml(o) {
    return '<div class="empty' + (o.variant ? " empty--" + o.variant : "") + '">' + icon(o.icon, { size: "lg", cls: "empty__icon" }) +
      '<div class="empty__title">' + esc(o.title) + '</div><div class="empty__desc">' + esc(o.desc) + "</div>" +
      (o.actions ? '<div class="empty__actions">' + o.actions + "</div>" : "") + "</div>";
  }
  function cmdButton(id, cls) {
    var c = commands[id];
    return '<button type="button" class="btn btn--sm' + (cls ? " " + cls : "") + '" data-cmd="' + id + '" data-fk="e:' + id + '"' + (isEnabled(c) ? "" : ' aria-disabled="true"') + ">" + esc(title(c)) + "</button>";
  }
  function setCount(node, n) {
    if (!node) return;
    node.hidden = !n;
    node.textContent = n ? i18n.formatNumber(n) : "";
  }

  /* Panel content is drawn by js/screens/panels.js. */
  function renderPanel1() { hook("p1", PANELS.p1.body); }
  function renderPanel2() { hook("p2", PANELS.p2.body); }
  function renderPanel3() { hook("p3", PANELS.p3.body); }
  function renderPanel4() { hook("p4", PANELS.p4.body); }

  function panelTarget(key) {
    var panel = PANELS[key];
    if (layout.panelCollapsed[key]) return panel.el.querySelector(".panel__toggle");
    return panel.body.querySelector('[role="option"][tabindex="0"], [role="treeitem"][tabindex="0"], [data-primary][tabindex="0"]') ||
      panel.body.querySelector("button:not([aria-disabled='true']), input") || panel.el.querySelector(".panel__toggle");
  }

  /* ------------------------------------------------------------------------
     7. Stage bar and graph (revision 2: docs/09-graph-revision.md)
     Three views of one tree:
       full    no pane open: the focused project's tree grows from the dock,
               where every project sits at a size that shows its state
       slim    a pane is open: the same tree as an indented outline, in a
               column beside the panes
       agent   Show Activity: the column moves one level in, to one agent
               and the list of what it did, with its pane beside it
     ------------------------------------------------------------------------ */
  function renderStageBar() {
    var p = focusedProject();
    var slimToggle = commands["graph-focus"];
    el.stageBar.innerHTML =
      (p
        ? '<h1 class="toolbar__title truncate" data-no-l10n>' + esc(p.name) + '</h1><span class="badge badge--mono" data-no-l10n>' + icon("branch", { size: "xs" }) + '<span class="truncate">' + esc(p.branch) + "</span></span>"
        : '<h1 class="toolbar__title truncate">' + esc(t("app.status.noProject")) + "</h1>") +
      '<span class="toolbar__spacer"></span>' +
      stageButton("spawn-agent", true) + stageButton("new-terminal", true) + '<span class="toolbar__sep"></span>' + stageButton("board", true) +
      '<button type="button" class="btn btn--ghost btn--icon btn--sm" data-cmd="graph-focus" data-fk="sb:graph-focus" aria-pressed="' + (layout.graphFocus ? "true" : "false") + '"' +
      (isEnabled(slimToggle) ? "" : ' aria-disabled="true"') + ' aria-label="' + esc(t("cmd.graph-focus")) + '" data-tooltip="' + esc(t("cmd.graph-focus")) + '" data-tooltip-kbd="key:graph-focus">' + icon("graph") + "</button>" +
      '<button type="button" class="btn btn--ghost btn--icon btn--sm" data-cmd="activity" data-fk="sb:activity" aria-pressed="' + (zoomId() ? "true" : "false") + '"' +
      (isEnabled(commands.activity) ? "" : ' aria-disabled="true"') + ' aria-label="' + esc(t("cmd.activity")) + '" data-tooltip="' + esc(t("cmd.activity")) + '" data-tooltip-kbd="key:activity">' + icon("activity") + "</button>";
    fixStops(el.stageBar, "button");
  }
  function stageButton(id, withLabel) {
    var c = commands[id];
    var label = title(c).replace(/\u2026$/, "");
    return '<button type="button" class="btn btn--sm" data-cmd="' + id + '" data-fk="sb:' + id + '"' + (isEnabled(c) ? "" : ' aria-disabled="true"') +
      ' aria-label="' + esc(label) + '" data-tooltip="' + esc(label) + '" data-tooltip-kbd="key:' + c.key + '">' + icon(c.icon, { size: "sm" }) + (withLabel ? '<span class="btn__label">' + esc(label) + "</span>" : "") + "</button>";
  }

  /** A shortcut in the form aria-keyshortcuts expects, e.g. "Shift+Meta+E". */
  function ariaKeys(id) {
    return keys.combo(id).split("+").map(function (k) { return { mod: "Meta", ctrl: "Control", alt: "Alt", shift: "Shift" }[k] || k.toUpperCase(); }).join("+");
  }

  /** What assistive technology hears for a node: name, function, status, driver, then where it sits. */
  function nodeLabel(s, parent, paneN) {
    var kind = shownStatus(s);
    var live = s.streaming && kind === "running" && !waitingForNetwork(s);
    var bits = [s.kind === "ghostty"
      ? t("app.graph.node.terminal", { name: s.name, driver: mock.driverLabel[s.driver] })
      : t("app.graph.node.label", { name: s.name, fn: t("fn." + s.fn), status: waitingForNetwork(s) ? t("app.session.waitingNetwork") : t("status." + kind), driver: mock.driverLabel[s.driver] })];
    if (live) bits.push(t("app.graph.node.live"));
    if (parent) bits.push(t("app.graph.node.sub", { parent: parent.name }));
    if (paneN >= 0) bits.push(t("app.graph.node.pane", { n: paneN + 1 }));
    return bits.join(", ");
  }

  /* A node is a tree item: one Tab stop for the whole tree, arrow keys inside
     (js/screens/graph.js). Selected = its pane is open; current = its pane has
     the keyboard. The Show Activity button beside it is a pointer shortcut
     for a command that is also in the node's menu and on the keyboard, so it
     is hidden from assistive technology rather than nested in the item. */
  function nodeHtml(s, o) {
    var kind = shownStatus(s);
    var n = visiblePanes().indexOf(s.id);
    var agent = s.kind === "harness";
    var live = s.streaming && kind === "running" && !waitingForNetwork(s);
    var current = s.id === focusedPaneId();
    var cls = "node" + (agent ? "" : " node--terminal") + (current ? " is-pane-focused" : "") + (o.lead ? " node--lead" : "");
    return '<span class="gnode' + (agent ? " gnode--agent" : " gnode--loose") + (live ? " is-live" : "") + (o.end ? " gnode--end" : "") + '" role="none">' +
      '<button type="button" class="' + cls + '" role="treeitem" data-node="' + s.id + '" data-fk="node:' + s.id + '" tabindex="-1"' +
      ' aria-level="' + o.level + '" aria-posinset="' + o.pos + '" aria-setsize="' + o.size + '" aria-selected="' + (n >= 0 ? "true" : "false") + '"' + (current ? ' aria-current="true"' : "") +
      (agent ? ' aria-keyshortcuts="' + esc(ariaKeys("activity")) + '"' : "") +
      ' aria-label="' + esc(nodeLabel(s, o.parent, n)) + '">' +
      (n >= 0 ? '<span class="badge badge--solid badge--count node__tag" data-no-l10n>' + (n + 1) + "</span>" : "") +
      '<span class="node__head">' + statusGlyph(kind) + '<span class="node__name" data-no-l10n>' + esc(s.name) + "</span>" +
      (live ? '<span class="live"></span>' : "") + "</span>" +
      '<span class="node__meta">' + (waitingForNetwork(s) ? "<span>" + esc(t("app.session.waitingNetwork")) + "</span>" : (agent ? "<span>" + esc(t("fn." + s.fn)) + "</span>" : "") + '<span data-no-l10n>' + esc(mock.driverLabel[s.driver]) + "</span>") +
      (agent ? "" : '<span data-no-l10n>' + esc(s.tty) + "</span>") + "</span></button>" +
      (agent
        ? '<button type="button" class="btn btn--ghost btn--icon btn--sm gnode__action" tabindex="-1" aria-hidden="true" data-act="node-activity" data-id="' + s.id + '" aria-pressed="' + (o.lead ? "true" : "false") + '"' +
          ' aria-label="' + esc(t("app.graph.activity.of", { name: s.name })) + '" data-tooltip="' + esc(t("app.graph.activity.of", { name: s.name })) + '" data-tooltip-kbd="key:activity">' + icon("activity", { size: "sm" }) + "</button>"
        : "") + "</span>";
  }

  /** The tree of sessions under the given roots. lead marks the agent the column is zoomed into. */
  function treeHtml(p, roots, label, lead) {
    var all = sessionsOf(p.id);
    function lastAgent(list) {
      var last = -1;
      list.forEach(function (x, i) { if (x.kind === "harness") last = i; });
      return last;
    }
    /* end: the last sibling that has an edge, which is where the outline's rail stops. */
    function branch(s, level, i, size, parent, end) {
      var kids = all.filter(function (c) { return c.parentId === s.id; });
      var last = lastAgent(kids);
      return '<div class="branch" role="none">' + nodeHtml(s, { level: level, pos: i + 1, size: size, parent: parent, lead: s.id === lead, end: end }) +
        (kids.length ? '<div class="branch__kids" role="group">' + kids.map(function (c, j) { return branch(c, level + 1, j, kids.length, s, j === last); }).join("") + "</div>" : "") + "</div>";
    }
    var lastRoot = lastAgent(roots);
    return '<div class="gtree" role="tree" aria-multiselectable="true" aria-label="' + esc(label) + '" aria-describedby="graph-hint">' +
      roots.map(function (s, i) { return branch(s, 1, i, roots.length, null, i === lastRoot); }).join("") + "</div>";
  }
  function rootsOf(p) {
    var all = sessionsOf(p.id);
    /* Agents first, then the person's own terminals; a sub-agent whose parent has ended moves up a level. */
    var top = all.filter(function (x) { return !x.parentId || all.indexOf(mock.sessionById[x.parentId]) < 0; });
    return top.filter(function (x) { return x.kind === "harness"; }).concat(top.filter(function (x) { return x.kind !== "harness"; }));
  }
  function hintHtml() {
    return '<p class="sr-only" id="graph-hint">' + esc(t("app.graph.hint", { key: keys.label("key:activity") })) + "</p>";
  }

  /* Projects are drawn at three sizes: in focus, passive (work going on in the
     background) and inactive. Size is never the only signal: the one in focus
     has a heavier accent outline, says "in focus" and is marked current; a
     passive one shows its counts; an inactive one is one line with a dashed
     outline. */
  function projectNodeHtml(p, state) {
    var c = counts(p.id);
    var label = t("app.graph.project.label", { name: p.name, state: t("app.graph." + (state === "passive" ? "background" : state)), signals: signalsLabel(c) });
    return '<button type="button" class="node node--project node--' + state + '" data-orch="' + p.id + '" data-state="' + state + '" data-fk="orch:' + p.id + '"' +
      (state === "focus" ? ' aria-current="true"' : "") + ' aria-label="' + esc(label) + '"' +
      (state === "focus" ? "" : ' data-tooltip="' + esc(p.name + " \u00b7 " + t("app.graph." + (state === "passive" ? "background" : "inactive"))) + '"') + ">" +
      '<span class="node__head">' + icon(folderDenied(p.id) ? "lock" : "project", state === "inactive" ? { size: "sm" } : undefined) + '<span class="node__name" data-no-l10n>' + esc(p.name) + "</span>" +
      (state === "focus" ? signalsHtml(c) : "") + "</span>" +
      (state === "focus" ? '<span class="node__meta"><span>' + esc(t("app.graph.focus")) + '</span><span data-no-l10n>' + esc(p.branch) + "</span></span>" : "") +
      (state === "passive" ? '<span class="node__row">' + signalsHtml(c) + "</span>" : "") +
      "</button>";
  }

  /* Which projects fit in the dock, in Panel 1 order. Passive projects are
     placed before inactive ones; the rest are behind "N more projects". */
  var lastDock = null;
  function dockFit(p) {
    var list = projects();
    var gap = px("--space-3");
    var room = el.stage.clientWidth - px("--dock-pad") * 2 - px("--node-project-focus-w") - px("--dock-more-w") - gap;
    var state = {};
    var full = false;
    state[p.id] = "focus";
    ["passive", "inactive"].forEach(function (want) {
      var w = px("--node-project-" + want + "-w") + gap;
      list.forEach(function (x) {
        if (full || x.id === p.id || projectState(x) !== want) return;
        if (room < w) { full = true; return; }
        room -= w;
        state[x.id] = want;
      });
    });
    var shown = list.filter(function (x) { return !!state[x.id]; });
    return { shown: shown, state: state, rest: list.length - shown.length, key: shown.map(function (x) { return x.id + state[x.id].charAt(0); }).join(",") };
  }

  function dockHtml(p) {
    var fit = dockFit(p);
    lastDock = fit.key;
    return '<div class="graph__dock" role="toolbar" aria-label="' + esc(t("app.graph.dock")) + '">' +
      fit.shown.map(function (x) { return projectNodeHtml(x, fit.state[x.id]); }).join("") +
      (fit.rest > 0 ? '<button type="button" class="btn btn--sm" data-more-projects data-fk="orch:more">' + esc(t("app.graph.more", { count: fit.rest })) + "</button>" : "") + "</div>";
  }

  function treeDown() { return settings.get("tree") === "down"; }
  /** Parts in visual order: the tree grows away from the dock, upward by default. */
  function stacked(tree, dock) { return treeDown() ? dock + tree : tree + dock; }

  function graphBody(p) {
    var s = st();
    if (s === "loading") {
      return '<div class="graph__skeleton" role="status" aria-label="' + esc(t("app.loading.graph")) + '"><span class="skeleton"></span><span class="skeleton"></span><span class="skeleton"></span><span class="skeleton"></span></div>';
    }
    if (!p) {
      return '<div class="graph__center">' + emptyHtml({ icon: "project", title: t("app.empty.firstRun.title"), desc: t("app.empty.firstRun.desc"), actions: cmdButton("add-project", "btn--primary") }) + "</div>";
    }
    if (folderDenied(p.id)) {
      return stacked('<div class="graph__center">' + emptyHtml({
        icon: "lock", variant: "warning", title: t("app.empty.denied.title"), desc: t("app.empty.denied.desc", { os: t("app.os." + settings.get("platform")), path: p.cwd }),
        actions: '<button type="button" class="btn btn--sm btn--primary" data-act="choose-again" data-fk="e:choose">' + esc(t("app.empty.denied.choose")) + '</button><button type="button" class="btn btn--sm" data-act="allow-help" data-fk="e:how">' + esc(t("app.empty.denied.how")) + "</button>"
      }) + "</div>", '<div class="graph__dockbar">' + dockHtml(p) + "</div>");
    }
    if (!sessionsOf(p.id).length) {
      return stacked('<div class="graph__center">' + emptyHtml({ icon: "agent", title: t("app.empty.noSessions.title"), desc: t("app.empty.noSessions.desc"), actions: cmdButton("spawn-agent", "btn--primary") + cmdButton("new-terminal") }) + "</div>",
        '<div class="graph__dockbar">' + dockHtml(p) + "</div>");
    }
    var hidden = layout.graphFocus ? visiblePanes().length : 0;
    return (hidden ? '<div class="pane__notice"><span class="grow">' + esc(t("app.graph.panesHidden", { count: hidden })) + '</span><button type="button" class="btn btn--sm" data-cmd="graph-focus" data-fk="g:show">' + esc(t("app.graph.showPanes")) + "</button></div>" : "") +
      '<div class="graph__scroll"><div class="graph__canvas">' + stacked(treeHtml(p, rootsOf(p), t("app.graph.nodes", { project: p.name })), dockHtml(p)) + "</div></div>" + hintHtml();
  }

  /* Narrow column beside the panes: the same tree as an indented outline. */
  function slimBody(p) {
    var spine = '<div class="graph__spine">' + treeHtml(p, rootsOf(p), t("app.graph.nodes", { project: p.name })) + "</div>";
    var foot = '<div class="graph__foot">' + projectNodeHtml(p, "focus") +
      '<label class="sr-only" for="graph-project">' + esc(t("app.graph.switch")) + '</label><span class="select select--sm"><select class="select__native" id="graph-project" data-fk="g:select" data-no-l10n>' +
      projects().map(function (x) { return '<option value="' + x.id + '"' + (x.id === p.id ? " selected" : "") + ">" + esc(x.name) + "</option>"; }).join("") +
      "</select>" + icon("chevron-down", { size: "sm", cls: "select__chevron" }) + "</span></div>";
    return stacked(spine, foot) + hintHtml();
  }

  /* One level in: the agent, the agents above and below it, and what it did.
     js/screens/graph.js fills the activity list. */
  function agentBody(p, s) {
    var top = s;
    while (top.parentId && mock.sessionById[top.parentId] && mock.sessionById[top.parentId].projectId === p.id) top = mock.sessionById[top.parentId];
    return '<div class="graph__bar"><button type="button" class="btn btn--ghost btn--sm graph__back" data-act="activity-back" data-fk="g:back" aria-label="' + esc(t("app.graph.back", { project: p.name })) + '"' +
      ' data-tooltip="' + esc(t("app.graph.back", { project: p.name })) + '" data-tooltip-kbd="key:activity">' + icon("chevron-left", { size: "sm" }) + '<span class="truncate" data-no-l10n>' + esc(p.name) + "</span></button></div>" +
      '<div class="graph__lineage">' + treeHtml(p, [top], t("app.graph.lineage", { name: top.name }), s.id) + "</div>" +
      '<section class="activity" id="activity" data-session="' + s.id + '" aria-labelledby="activity-h"></section>' + hintHtml();
  }

  /** change: "in" or "out" when the column moves between the project and one agent. */
  function renderGraph(change) {
    var p = focusedProject();
    var slim = isSlim() && !!p;
    var zoom = slim ? zoomId() : null;
    var before = hook("graphBefore", el.graph);
    el.graph.classList.toggle("graph--slim", slim);
    el.graph.classList.toggle("graph--agent", !!zoom);
    el.graph.innerHTML = zoom ? agentBody(p, mock.sessionById[zoom]) : slim ? slimBody(p) : graphBody(p);
    /* js/screens/graph.js adds the scope card, edges, arrow keys, the activity list and motion. */
    hook("graph", el.graph, { slim: slim, project: p, zoom: zoom, before: before, change: typeof change === "string" ? change : null });
    var select = $("graph-project");
    if (select) select.addEventListener("change", function () { focusProject(select.value); });
  }

  function graphTarget() {
    return el.graph.querySelector('.node[tabindex="0"]') || el.graph.querySelector("button:not([aria-disabled='true']):not([tabindex='-1']), select") || el.stage;
  }

  /** Activity list: show the pane as it was at one action (stands in for scrolling the terminal's history). */
  function showInPane(sessionId, action) {
    var s = mock.sessionById[sessionId];
    if (!s || !action) return;
    jumped[sessionId] = action;
    keepFocus(renderStrip);
    var pane = paneEl(sessionId);
    if (pane) pane.scrollIntoView({ block: "nearest", inline: "nearest" });
    say(t("app.activity.shown", { name: s.name, time: i18n.formatTime(new Date(action.at)) }));
  }

  /* ------------------------------------------------------------------------
     8. Pane strip
     Talos draws the pane header only. The body stands in for the Ghostty
     surface: it shows a few illustrative lines of the CLI's own output and
     takes focus, nothing more.
     ------------------------------------------------------------------------ */
  var geomObserver = "ResizeObserver" in global ? new ResizeObserver(function (entries) {
    entries.forEach(function (entry) { measure(entry.target); });
  }) : null;

  function measure(term) {
    var pane = term.closest(".pane");
    var probe = term.querySelector(".pane__probe");
    if (!pane || !probe) return;
    var cs = getComputedStyle(term);
    var cell = probe.getBoundingClientRect().width / 10;
    var line = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4;
    if (!cell || !line) return;
    var cols = Math.max(1, Math.floor((term.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) / cell));
    var rows = Math.max(1, Math.floor((term.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) / line));
    var id = pane.getAttribute("data-pane");
    var prev = geom[id];
    if (prev && prev.cols === cols && prev.rows === rows) return;
    geom[id] = { cols: cols, rows: rows };
    var badge = pane.querySelector("[data-geom]");
    if (badge) {
      badge.textContent = cols + "\u00d7" + rows;
      badge.setAttribute("aria-label", t("app.pane.geometry", { cols: cols, rows: rows }));
    }
    if (id === focusedPaneId()) keepFocus(renderStatusbar);
    hook("paneMap");
  }

  function termHtml(s, p) {
    function L(html) { return '<span class="term__line">' + html + "</span>"; }
    var cwd = esc(p.cwd + "/" + s.worktree);
    var cursor = '<span class="term__cursor"></span>';
    var probe = '<span class="pane__probe" aria-hidden="true">MMMMMMMMMM</span>';
    /* Show in Pane (activity list): stands in for the terminal scrolled back to that action. */
    var j = jumped[s.id];
    if (j) {
      var tool = { command: "Bash", edit: "Edit", read: "Read", tool: "Tool", approval: "Bash", spawn: "Task", message: "" }[j.kind];
      return probe + L('<span class="t-bold">' + esc(mock.driverLabel[s.driver]) + '</span> <span class="t-dim">\u00b7 ' + cwd + "</span>") + L("") +
        L('<span class="t-green">\u23fa</span> ' + (tool ? '<span class="t-bold">' + tool + "</span>(" + esc(j.detail) + ")" : esc(j.detail))) +
        L('  <span class="' + (j.result === "error" ? "t-red" : "t-dim") + '">\u23bf ' + esc(t("status." + j.result)) + "</span>");
    }
    if (s.kind === "ghostty") {
      if (cleared[s.id]) return probe + L('<span class="t-green">\u276f</span> ' + cursor);
      if (s.command) return probe + L('<span class="t-dim">' + cwd + "</span>") + L('<span class="t-green">\u276f</span> ' + esc(s.command)) + L(cursor);
      return probe + L('<span class="t-dim">' + cwd + "</span>") + L('<span class="t-green">\u276f</span> git status -sb') + L("## " + esc(p.branch)) +
        L(' <span class="t-red">M</span> src/panes/strip.ts') + L("") + L('<span class="t-green">\u276f</span> ' + cursor);
    }
    var head = L('<span class="t-bold">' + esc(mock.driverLabel[s.driver]) + '</span> <span class="t-dim">\u00b7 ' + cwd + "</span>") + L("");
    var prompt = L('<span class="t-magenta">\u276f</span> ' + cursor);
    if (cleared[s.id]) return probe + head + prompt;
    var kind = shownStatus(s);
    if (kind === "running") {
      return probe + head + L('<span class="t-magenta">\u276f</span> run the tests for the pane strip') + L("") +
        L('<span class="t-green">\u23fa</span> <span class="t-bold">Bash</span>(npm test -- panes)') + L('  <span class="t-dim">\u23bf 41 passed, 2 running\u2026</span>') + L(cursor);
    }
    if (kind === "waiting") {
      return probe + head + L('<span class="t-green">\u23fa</span> <span class="t-bold">Edit</span>(src/panes/splitter.ts)') + L('  <span class="t-dim">\u23bf 2 additions, 1 removal</span>') + L("") +
        L('<span class="t-yellow t-bold">Bash command</span>') + L("  git push origin " + esc(p.branch)) + L('<span class="t-dim">Do you want to proceed?</span>') +
        L('<span class="t-blue">\u276f 1. Yes</span>') + L("  2. No, and tell the agent what to do differently") + L(cursor);
    }
    if (kind === "error") {
      return probe + head + L('<span class="t-green">\u23fa</span> <span class="t-bold">Bash</span>(npm run build)') + L('  <span class="t-red">\u23bf error TS2345 in src/panes/strip.ts</span>') + L("") + L('<span class="t-dim">[process exited with code 1]</span>');
    }
    return probe + head + L('<span class="t-green">\u23fa</span> Done. 3 files changed.') + L("") + prompt;
  }

  function paneButton(id, act, labelKey, iconName, kbd, disabled) {
    return '<button type="button" class="btn btn--ghost btn--icon btn--sm" data-pane-act="' + act + '" data-fk="pb:' + id + ":" + act + '"' + (disabled ? ' aria-disabled="true"' : "") +
      ' aria-label="' + esc(t(labelKey)) + '" data-tooltip="' + esc(t(labelKey)) + '"' + (kbd ? ' data-tooltip-kbd="key:' + kbd + '"' : "") + ">" + icon(iconName, { size: "sm" }) + "</button>";
  }

  function paneMenu(id) {
    var ids = visiblePanes();
    var i = ids.indexOf(id);
    var session = mock.sessionById[id];
    var items = [
      { label: t("cmd.move-left"), disabled: i <= 0, onSelect: function () { movePane(id, -1); } },
      { label: t("cmd.move-right"), disabled: i >= ids.length - 1, onSelect: function () { movePane(id, 1); } },
      { label: t("cmd.reset-width"), onSelect: function () { delete layout.paneWidths[id]; saveLayout(); keepFocus(renderStrip); } },
      SEP,
      { label: t("cmd.detach"), shortcut: "key:detach", onSelect: function () { detachPane(id); } }
    ];
    if (session) {
      items.splice(3, 0, SEP,
        { label: t("cmd.interrupt"), shortcut: "key:interrupt", disabled: !coreOk(), onSelect: function () { interrupt(id); } },
        { label: t("cmd.clear"), disabled: !coreOk(), onSelect: function () { cleared[id] = true; keepFocus(renderStrip); } });
      items.push({ label: t("cmd.end-session"), danger: true, disabled: !coreOk(), onSelect: function () { endSession(id); } });
    }
    return items;
  }

  function buildPane(id, index) {
    var info = paneInfo(id);
    var s = info.session;
    var pane = doc.createElement("section");
    pane.className = "pane" + (info.kind === "board" ? " pane--board" : "") + (id === focusedPaneId() ? " is-focused" : "") + (st() === "error" ? " is-stale" : "");
    pane.id = "pane-" + id.replace(/[^a-z0-9]/gi, "-");
    pane.setAttribute("data-pane", id);
    pane.setAttribute("aria-label", t("app.pane.toolbar", { name: info.name }));

    var kind = s ? shownStatus(s) : null;
    var g = geom[id];
    var header =
      '<div class="toolbar pane__header" role="toolbar" aria-label="' + esc(t("app.pane.toolbar", { name: info.name })) + '">' +
      '<span class="badge badge--solid badge--count" data-no-l10n><span class="sr-only">' + esc(t("app.pane.number")) + " </span>" + (index + 1) + "</span>" +
      (s ? statusGlyph(kind, t("status." + kind)) : icon("board")) +
      '<h2 class="toolbar__title truncate" data-no-l10n>' + esc(info.name) + "</h2>" +
      '<span class="pane__meta">' + (info.project.id !== focusedId() ? '<span class="badge badge--accent" data-no-l10n>' + esc(info.project.name) + "</span>" : "") + (s
        ? '<span class="badge" data-no-l10n>' + esc(mock.driverLabel[s.driver]) + '</span><span class="badge badge--mono" data-no-l10n>' + esc(s.tty) + '</span><span class="badge badge--mono" data-geom data-no-l10n>' + (g ? g.cols + "\u00d7" + g.rows : "") + "</span>"
        : "") + "</span>" +
      (s ? paneButton(id, "interrupt", "cmd.interrupt", "stop", "interrupt", !coreOk()) + paneButton(id, "clear", "cmd.clear", "eraser", null, !coreOk()) : "") +
      paneButton(id, "detach", "cmd.detach", "detach", "detach") +
      '<button type="button" class="btn btn--ghost btn--icon btn--sm" data-pane-more data-fk="pb:' + id + ':more" aria-label="' + esc(t("app.pane.more")) + '" data-tooltip="' + esc(t("app.pane.more")) + '">' + icon("more", { size: "sm" }) + "</button></div>";

    var body;
    if (info.kind === "board") {
      body = '<div class="pane__body" data-board="' + info.project.id + '"></div>';
    } else if (attaching[id]) {
      body = '<div class="pane__body"><div class="pane__loading" role="status" aria-label="' + esc(t("app.pane.attaching", { tty: s.tty })) + '"><span class="skeleton" style="--w:62%"></span><span class="skeleton" style="--w:44%"></span><span class="skeleton" style="--w:70%"></span></div></div>';
    } else {
      var notice = "";
      if (st() === "error") notice = '<div class="pane__notice">' + icon("plug", { size: "sm" }) + "<span>" + esc(t("app.pane.stale")) + "</span></div>";
      else if (kind === "starting") notice = '<div class="pane__notice" role="status"><span class="spinner spinner--sm" aria-hidden="true"></span><span>' + esc(t("app.pane.starting", { driver: mock.driverLabel[s.driver] })) + "</span></div>";
      else if (waitingForNetwork(s)) notice = '<div class="pane__notice">' + icon("wifi-off", { size: "sm" }) + "<span>" + esc(t("app.pane.waitingNetwork")) + "</span></div>";
      else if (jumped[id]) notice = '<div class="pane__notice" data-jumped>' + icon("clock", { size: "sm" }) + '<span class="grow">' + esc(t("app.pane.jumped", { time: i18n.formatTime(new Date(jumped[id].at)) })) + '</span><button type="button" class="btn btn--sm" data-pane-act="live" data-fk="pb:' + id + ':live">' + esc(t("app.pane.live")) + "</button></div>";
      else if (kind === "error") notice = '<div class="pane__notice">' + statusGlyph("error") + '<span class="grow">' + esc(t("app.pane.exited", { code: 1 })) + '</span><button type="button" class="btn btn--sm" data-pane-act="restart" data-fk="pb:' + id + ':restart">' + esc(t("app.pane.restart")) + "</button></div>";
      body = '<div class="pane__body">' + notice +
        '<div class="term pane__term" tabindex="0" role="group" data-fk="term:' + id + '" aria-label="' + esc(t("app.pane.terminal", { name: info.name })) + '" data-no-l10n>' +
        (kind === "starting" ? '<span class="pane__probe" aria-hidden="true">MMMMMMMMMM</span>' : termHtml(s, info.project)) + "</div></div>";
    }
    pane.innerHTML = header + body;

    ui.toolbar(pane.querySelector(".pane__header"));
    ui.menuButton(pane.querySelector("[data-pane-more]"), function () { return paneMenu(id); }, { placement: "bottom-end" });
    var term = pane.querySelector(".pane__term");
    if (term && geomObserver) geomObserver.observe(term);
    if (info.kind === "board") hook("board", pane.querySelector(".pane__body"), info.project);   /* js/screens/board.js */
    return pane;
  }

  /** Default width of a pane. The board opens at its default or at the width of
      the strip, whichever is smaller, so its four columns are visible at once. */
  function paneBase(kind) {
    if (kind !== "board") return px("--pane-term-w");
    var room = el.strip.clientWidth ? el.strip.clientWidth - px("--splitter-hit") : px("--pane-board-w");   /* leave room for the pane's own splitter */
    return Math.max(px("--pane-board-min-w"), Math.min(px("--pane-board-w"), room));
  }

  function renderStrip() {
    var ids = visiblePanes();
    var slim = isSlim();
    el.stripWrap.hidden = !slim;
    el.graphSep.hidden = !slim;
    if (slim) split.graph.set(layout.graphSlimWidth || px("--graph-slim-w"), true);
    else clearSize(el.graph);

    if (geomObserver) geomObserver.disconnect();
    el.strip.innerHTML = "";
    if (!slim) { hook("strip", el.strip, el.paneMap); return; }
    ids.forEach(function (id, i) {
      var info = paneInfo(id);
      var pane = buildPane(id, i);
      var sep = doc.createElement("div");
      sep.className = "splitter";
      el.strip.appendChild(pane);
      el.strip.appendChild(sep);
      var base = paneBase(info.kind);
      var handle = ui.splitter(sep, {
        target: pane, axis: "x", edge: "start", min: px("--pane-min-w"), max: px("--pane-max-w"), initial: base,
        name: t("app.split.pane", { name: info.name }),
        onResize: function (w) {
          if (w === base) delete layout.paneWidths[id]; else layout.paneWidths[id] = w;
          saveLayout();
        }
      });
      if (layout.paneWidths[id]) handle.set(layout.paneWidths[id], true);
    });
    hook("strip", el.strip, el.paneMap);   /* pane map and drag to reorder: js/screens/graph.js */
  }

  /* ------------------------------------------------------------------------
     9. Banners and status bar
     ------------------------------------------------------------------------ */
  function banner(variant, role, lead, titleText, bodyText, actions) {
    return '<div class="banner' + (variant ? " banner--" + variant : "") + '" role="' + role + '">' + lead +
      '<span class="banner__text">' + (titleText ? '<span class="banner__title">' + esc(titleText) + "</span> " : "") + esc(bodyText) + "</span>" +
      (actions ? '<span class="banner__actions">' + actions + "</span>" : "") + "</div>";
  }
  function dismissButton(what) {
    return '<button type="button" class="btn btn--ghost btn--icon btn--sm" data-dismiss="' + what + '" data-fk="bn:' + what + '" aria-label="' + esc(t("action.dismiss")) + '">' + icon("close", { size: "sm" }) + "</button>";
  }

  function renderBanners() {
    var s = st();
    var html = "";
    var queued = layout.routerQueue.length;
    if (crashRecovered) {
      html += banner("success", "status", icon("check-circle"), t("app.banner.crash.title"), t("app.banner.crash.body", { count: mock.sessions.length - crashEnded.length }) +
        (crashEnded.length ? " " + t("app.banner.crash.ended", { count: crashEnded.length, names: crashEnded.map(function (x) { return x.name; }).join(", ") }) : ""), dismissButton("crash"));
    }
    if (s === "offline") {
      html += banner("warning", "status", icon("wifi-off"), t("app.banner.offline.title"), t("app.banner.offline.body") + (queued ? " " + t("app.banner.offline.queued", { count: queued }) : ""));
    }
    if (s === "error") {
      html += banner("danger", "alert", retry.running ? '<span class="spinner spinner--sm" aria-hidden="true"></span>' : icon("plug"), t("app.banner.core.title"), retry.text || t("app.banner.core.body"),
        '<button type="button" class="btn btn--sm" data-retry data-fk="bn:retry"' + (retry.running ? ' aria-disabled="true"' : "") + ">" + esc(t("action.retry")) + "</button>");
    }
    if (s === "partial") {
      var total = sessionsOf(focusedId()).length;
      html += banner("", "status", '<span class="spinner spinner--sm" aria-hidden="true"></span>', "", t("app.banner.partial", { done: Math.min(PARTIAL_DONE, total), total: total }));
    }
    if (updateReady && !updateDismissed) {
      html += banner("info", "status", icon("arrow-down"), t("app.banner.update.title"), t("app.banner.update.body"),
        '<button type="button" class="btn btn--sm" data-act="release-notes" data-fk="bn:notes">' + esc(t("app.banner.update.notes")) + "</button>" + dismissButton("update"));
    }
    el.banners.innerHTML = html;
  }

  /* Retry with backoff: attempt 1 now, attempt 2 after 1s, attempt 3 after 2s.
     The third attempt succeeds and returns the prototype to the Success state. */
  function stopRetry() {
    clearTimeout(retry.timer);
    retry.running = false;
    retry.attempt = 0;
    retry.text = "";
  }
  function startRetry() {
    if (retry.running || st() !== "error") return;
    retry.running = true;
    var waits = [0, 1000, 2000];
    function attempt(n) {
      retry.attempt = n;
      retry.text = t("app.banner.core.trying", { attempt: n });
      keepFocus(function () { renderBanners(); renderStatusbar(); });
      retry.timer = setTimeout(function () {
        if (n === 3) {
          stopRetry();
          settings.set("state", "success");
          ui.toast({ variant: "success", title: t("app.banner.core.ok"), description: t("app.banner.core.okDesc") });
          return;
        }
        retry.text = t("app.banner.core.wait", { count: waits[n] / 1000, attempt: n + 1 });
        keepFocus(renderBanners);
        retry.timer = setTimeout(function () { attempt(n + 1); }, waits[n]);
      }, 900);
    }
    attempt(1);
  }

  function flushQueue() {
    var n = layout.routerQueue.length;
    if (!n) return;
    var toast = ui.toast({ loading: true, title: t("app.router.flushing", { count: n }) });
    setTimeout(function () {
      layout.routerQueue = [];
      saveLayout();
      keepFocus(function () { renderBanners(); renderStatusbar(); });
      toast.update({ variant: "success", title: t("app.router.flushed", { count: n }) });
    }, 900);
  }

  /** Queue a router message while offline. Only the count is shown; the text is kept so it can be sent later. */
  function queueRouter(projectId, text) {
    layout.routerQueue.push({ projectId: projectId, text: text });
    saveLayout();
    renderBanners();
    renderStatusbar();
    say(t("app.router.queued", { count: layout.routerQueue.length }));
  }

  function renderStatusbar() {
    var s = st();
    var p = focusedProject();
    /* The live message node is kept across renders so a message is announced once. */
    var msg = $("status-msg");
    if (!msg) {
      msg = doc.createElement("span");
      msg.id = "status-msg";
      msg.className = "statusbar__item statusbar__item--shrink truncate";
      msg.setAttribute("role", "status");
    }
    var core;
    if (s === "error") {
      core = '<button type="button" class="statusbar__item statusbar__item--danger" data-retry data-fk="st:core">' + icon("plug", { size: "xs" }) +
        esc(retry.running ? t("app.status.reconnecting", { attempt: retry.attempt }) : t("app.status.disconnected")) + "</button>";
    } else if (s === "loading" || s === "partial") {
      core = '<span class="statusbar__item"><span class="spinner spinner--sm" aria-hidden="true"></span>' + esc(t("app.status.restoring")) + "</span>";
    } else {
      core = '<span class="statusbar__item statusbar__item--success">' + icon("plug", { size: "xs" }) + esc(t("app.status.connected")) + "</span>";
    }
    var offline = s === "offline"
      ? '<span class="statusbar__item statusbar__item--warning">' + icon("wifi-off", { size: "xs" }) + esc(layout.routerQueue.length ? t("app.status.offlineQueued", { count: layout.routerQueue.length }) : t("app.status.offline")) + "</span>"
      : "";
    var id = focusedPaneId();
    var info = id ? paneInfo(id) : null;
    var g = id ? geom[id] : null;
    var scope = layout.scopeMode;
    var c = scopeCounts(scope);

    el.statusbar.innerHTML =
      core + offline +
      (p
        ? '<button type="button" class="statusbar__item statusbar__item--shrink" data-switch-project data-fk="st:project" data-tooltip="' + esc(t("menu.switchProject")) + '">' + icon("project", { size: "xs" }) + '<span class="truncate" data-no-l10n>' + esc(p.name) + "</span></button>" +
          '<span class="statusbar__item statusbar__item--shrink">' + icon("branch", { size: "xs" }) + '<span class="truncate" data-no-l10n>' + esc(p.branch) + "</span></span>"
        : '<span class="statusbar__item">' + esc(t("app.status.noProject")) + "</span>") +
      "<span data-msg-slot></span>" +
      '<span class="statusbar__spacer"></span>' +
      (info && info.session ? '<span class="statusbar__item mono" data-no-l10n>' + esc(info.session.tty) + (g ? " \u00b7 " + g.cols + "\u00d7" + g.rows : "") + "</span>" : "") +
      '<span class="statusbar__item"><span class="caps">' + esc(t("menu.scope." + scope)) + "</span>" + signalsHtml(c) + "</span>" +
      (updateReady ? '<button type="button" class="statusbar__item" data-show-update data-fk="st:update">' + icon("arrow-down", { size: "xs" }) + esc(t("app.status.update")) + "</button>" : "");
    el.statusbar.querySelector("[data-msg-slot]").replaceWith(msg);
  }

  /* --- Render everything --------------------------------------------------- */
  function applyLayout() {
    syncRails();
    renderPanel1();
    renderPanel2();
    renderPanel4();
    renderStageBar();
    renderGraph();
    renderStrip();
    renderStatusbar();
  }

  function renderAll() {
    renderBanners();
    syncRails();
    renderPanel1();
    renderPanel2();
    renderPanel3();
    renderPanel4();
    renderStageBar();
    renderGraph();
    renderStrip();
    renderStatusbar();
    doc.title = (focusedProject() ? focusedProject().name + " \u2014 " : "") + "Talos";
  }

  /* ------------------------------------------------------------------------
     10. Dialogs
     ------------------------------------------------------------------------ */
  function dialogShell(id, titleText, bodyHtml, footerHtml, cls) {
    var dlg = doc.createElement("dialog");
    dlg.className = "dialog" + (cls ? " " + cls : "");
    dlg.setAttribute("aria-labelledby", id + "-title");
    dlg.innerHTML =
      '<form method="dialog" class="dialog__form" novalidate>' +
      '<div class="dialog__header"><h2 class="dialog__title" id="' + id + '-title">' + esc(titleText) + "</h2>" +
      '<button type="button" class="btn btn--ghost btn--icon btn--sm" data-close aria-label="' + esc(t("action.close")) + '">' + icon("close", { size: "sm" }) + "</button></div>" +
      '<div class="dialog__body">' + bodyHtml + "</div>" +
      '<div class="dialog__footer">' + footerHtml + "</div></form>";
    dlg.querySelectorAll("[data-close]").forEach(function (b) { b.addEventListener("click", function () { dlg.close("cancel"); }); });
    return dlg;
  }

  function openSpawnDialog(values) {
    var p = focusedProject();
    if (!p) return;
    values = values || {};
    var drivers = ["claude-code", "codex-cli", "rig-local"];
    var dlg = dialogShell("spawn", t("app.spawn.title"),
      '<p class="mono" data-no-l10n>' + esc(t("app.spawn.in", { project: p.name, path: p.cwd })) + "</p>" +
      '<div class="field field--wide"><label class="field__label" for="spawn-name">' + esc(t("app.spawn.name")) + ' <span class="field__required" aria-hidden="true">*</span></label>' +
      '<input class="input" id="spawn-name" name="name" required autofocus autocomplete="off" aria-describedby="spawn-name-err spawn-name-hint" value="' + esc(values.name || "") + '">' +
      '<span class="field__error" id="spawn-name-err" hidden>' + icon("alert", { size: "sm" }) + "<span>" + esc(t("app.spawn.nameError")) + "</span></span>" +
      '<span class="field__hint" id="spawn-name-hint">' + esc(t("app.spawn.protoHint")) + "</span></div>" +
      '<div class="field field--wide"><label class="field__label" for="spawn-driver">' + esc(t("app.spawn.driver")) + '</label><span class="select"><select class="select__native" id="spawn-driver" name="driver" data-no-l10n>' +
      drivers.map(function (d) { return '<option value="' + d + '"' + (values.driver === d ? " selected" : "") + ">" + esc(mock.driverLabel[d]) + "</option>"; }).join("") +
      "</select>" + icon("chevron-down", { size: "sm", cls: "select__chevron" }) + "</span></div>" +
      '<div class="field field--wide"><label class="field__label" for="spawn-task">' + esc(t("app.spawn.task")) + '</label><textarea class="textarea" id="spawn-task" name="task" aria-describedby="spawn-task-hint" placeholder="' + esc(t("app.spawn.taskPlaceholder")) + '">' + esc(values.task || "") + "</textarea>" +
      '<span class="field__hint" id="spawn-task-hint">' + esc(t("app.spawn.taskHint")) + "</span></div>",
      '<button type="button" class="btn" data-close>' + esc(t("action.cancel")) + '</button><button type="submit" class="btn btn--primary" value="confirm">' + esc(t("app.spawn.submit")) + "</button>");
    var form = dlg.querySelector("form");
    var name = dlg.querySelector("#spawn-name");
    var err = dlg.querySelector("#spawn-name-err");
    function setError(on) {
      err.hidden = !on;
      if (on) name.setAttribute("aria-invalid", "true"); else name.removeAttribute("aria-invalid");
    }
    name.addEventListener("input", function () { if (name.value.trim()) setError(false); });
    form.addEventListener("submit", function (e) {
      if (!name.value.trim()) { e.preventDefault(); setError(true); name.focus(); }
    });
    ui.openDialog(dlg, {
      removeOnClose: true,
      onClose: function (value) {
        if (value !== "confirm") return;
        spawnAgent({ name: name.value.trim(), driver: dlg.querySelector("#spawn-driver").value, task: dlg.querySelector("#spawn-task").value.trim(), onStarted: values.onStarted, onFailed: values.onFailed });
      }
    });
  }

  /* Check for Updates: there is no update server, so the answer is simulated. */
  function checkUpdates() {
    var toast = ui.toast({ loading: true, title: t("app.update.checking") });
    setTimeout(function () {
      if (st() === "offline" || st() === "error") {
        toast.update({ variant: "danger", title: t("app.update.failed"), description: t("app.update.failedDesc"), action: { label: t("action.retry"), onClick: checkUpdates } });
      } else if (updateReady) {
        updateDismissed = false;
        renderBanners();
        toast.update({ variant: "info", title: t("app.banner.update.title") });
      } else {
        toast.update({ variant: "success", title: t("app.update.none") });
      }
    }, 900);
  }

  var ALIASES = [["alt+t", "new-terminal"], ["alt+n", "spawn-agent"], ["alt+w", "detach"], ["alt+l", "router"], ["alt+,", "settings"]];
  function aliasFor(id) {
    var hit = ALIASES.filter(function (a) { return a[1] === id; })[0];
    if (hit) return hit[0];
    if (id === "pane-n" && isMac()) return "ctrl+1\u20139";
    if (id === "focus-next") return "f6";
    if (id === "focus-prev") return "shift+f6";
    return "";
  }
  function chordHtml(chord) {
    if (!chord) return "";
    var mac = isMac();
    var names = { ctrl: mac ? "\u2303" : "Ctrl", alt: mac ? "\u2325" : "Alt", shift: mac ? "\u21e7" : "Shift", mod: mac ? "\u2318" : "Ctrl" };
    return chord.split("+").map(function (k) { return '<kbd class="kbd">' + esc(names[k] || k.toUpperCase()) + "</kbd>"; }).join(mac ? "" : " ");
  }

  /** The shortcut table, generated from the command registry. Also used by Settings. */
  function shortcutsHtml() {
    var rows = commandOrder.filter(function (id) { return commands[id].key && commands[id].key.indexOf(":") < 0; }).map(function (id) {
      return { label: title(commands[id]).replace(/\u2026$/, ""), key: commands[id].key };
    });
    rows.push({ label: t("cmd.pane-n"), key: "pane-n" }, { label: t("cmd.project-n"), key: "project-n" }, { label: t("cmd.panel-n"), key: "panel-n" },
      { label: t("app.shortcuts.move"), key: "nudge" }, { label: t("app.shortcuts.approve"), key: "approve" }, { label: t("app.shortcuts.deny"), key: "deny" }, { label: t("app.shortcuts.newCard"), key: "new-card" });
    return "<p>" + esc(t("app.shortcuts.note")) + "</p>" +
      '<table class="table"><thead><tr><th scope="col">' + esc(t("app.shortcuts.command")) + '</th><th scope="col">' + esc(t("app.shortcuts.keys")) + '</th><th scope="col">' + esc(t("app.shortcuts.alias")) + "</th></tr></thead><tbody>" +
      rows.map(function (r) {
        return "<tr><td>" + esc(r.label) + '</td><td data-no-l10n>' + keys.html(r.key) + '</td><td data-no-l10n>' + chordHtml(aliasFor(r.key)) + "</td></tr>";
      }).join("") + "</tbody></table>";
  }
  function openShortcuts() {
    var dlg = dialogShell("shortcuts", t("app.shortcuts.title"), shortcutsHtml(),
      '<button type="button" class="btn btn--primary" data-close>' + esc(t("action.close")) + "</button>", "dialog--lg");
    ui.openDialog(dlg, { removeOnClose: true });
  }

  function openAbout() {
    var dlg = dialogShell("about", t("app.about.title"), "<p>" + esc(t("app.about.body")) + "</p>",
      '<button type="button" class="btn btn--primary" data-close>' + esc(t("action.close")) + "</button>", "dialog--sm");
    ui.openDialog(dlg, { removeOnClose: true });
  }

  function projectCommands() {
    return projects().map(function (p) {
      return { id: "project:" + p.id, title: p.name, subtitle: p.branch, group: t("cmd.group.projects"), icon: "project", keywords: "project switch focus " + p.repo, run: function () { focusProject(p.id); } };
    });
  }

  function openPalette(opts) {
    opts = opts || {};
    ui.palette.open({
      query: opts.query || "",
      placeholder: opts.placeholder,
      commands: function () {
        if (opts.projectsOnly) return projectCommands();
        var list = commandOrder.filter(function (id) { return commands[id].palette !== false && isEnabled(commands[id]); }).map(function (id) {
          var c = commands[id];
          return { id: id, title: title(c).replace(/\u2026$/, ""), group: t("cmd.group.commands"), icon: c.icon || "chevron-right", shortcut: c.key ? "key:" + c.key : undefined, run: function () { run(id); } };
        });
        settings.options.theme.forEach(function (v) {
          list.push({ id: "theme:" + v, title: t("menu.theme") + ": " + t("test.theme." + v), group: t("cmd.group.appearance"), icon: v === "dark" ? "moon" : v === "light" ? "sun" : "contrast", run: function () { settings.set("theme", v); } });
        });
        list = list.concat(projectCommands());
        if (hasProjects() && st() !== "empty") {
          mock.sessions.forEach(function (s) {
            var p = mock.projectById[s.projectId];
            if (folderDenied(p.id) || !inWorkspace(p.id)) return;
            list.push({ id: "session:" + s.id, title: s.name, subtitle: p.name + " \u00b7 " + s.tty, group: t("cmd.group.sessions"), icon: s.kind === "ghostty" ? "terminal" : "agent", keywords: "pane open " + mock.driverLabel[s.driver], run: function () { openPane(s.id); } });
          });
        }
        return list;
      }
    });
  }

  /* ------------------------------------------------------------------------
     11. Shortcuts, focus, context menus
     ------------------------------------------------------------------------ */
  /** Regions in visual order; focus-next and focus-prev walk this list. */
  function regions() {
    var list = [];
    function add(container, target) { if (container && target && target.offsetParent !== null) list.push({ container: container, target: target }); }
    function rail(side) {
      var r = rails[side];
      if (railCollapsed(side)) add(r.bar, r.bar.querySelector('button[tabindex="0"]') || r.bar.querySelector("button"));
      else { add(PANELS[r.first].el, panelTarget(r.first)); add(PANELS[r.second].el, panelTarget(r.second)); }
    }
    rail("left");
    add(el.graph, graphTarget());
    if (!el.stripWrap.hidden) visiblePanes().forEach(function (id) { add(paneEl(id), paneTarget(id)); });
    add(el.router, el.routerInput);
    rail("right");
    return list;
  }
  function moveRegion(step) {
    var list = regions();
    if (!list.length) return;
    if (ui.isRTL(el.window)) step = -step;
    var a = doc.activeElement;
    var i = -1;
    list.forEach(function (r, k) { if (r.container.contains(a)) i = k; });
    var next = i < 0 ? (step > 0 ? 0 : list.length - 1) : (i + step + list.length) % list.length;
    list[next].target.focus();
    var pane = list[next].container.getAttribute("data-pane");
    if (pane) setFocusedPane(pane);
  }

  function inTextField(node) {
    return !!node && (node.tagName === "INPUT" || node.tagName === "TEXTAREA" || node.tagName === "SELECT" || node.isContentEditable);
  }
  /* Windows and Linux: a plain Ctrl chord belongs to the terminal while one has focus. */
  function terminalOwns(chord, node) {
    if (isMac() || !node || !node.closest || !node.closest(".term")) return false;
    var bits = chord.split("+");
    return bits.length === 2 && bits[0] === "ctrl";
  }

  function onKeydown(e) {
    if (e.defaultPrevented || windowState !== "open") return;
    var target = e.target;
    var paletteOpen = ui.palette.isOpen();
    if (paletteOpen && keys.matches(e, "palette")) { e.preventDefault(); ui.palette.close(); return; }
    if (paletteOpen || doc.querySelector("dialog[open]")) return;

    var i;
    for (i = 0; i < commandOrder.length; i++) {
      var c = commands[commandOrder[i]];
      if (!c.key || c.id === "copy" || c.id === "paste") continue;   /* the system handles Copy and Paste */
      var chord = keys.combo(c.key);
      if (!chord || !keys.matchesCombo(e, chord)) continue;
      if (terminalOwns(chord, target)) return;
      if ((c.id === "undo" || c.id === "redo") && inTextField(target)) return;
      e.preventDefault();
      ui.menu.closeAll(false);
      run(c.id);
      return;
    }

    var n = keys.matches(e, "pane-n") || (isMac() && keys.matchesCombo(e, "ctrl+1\u20139"));
    if (n) {
      e.preventDefault();
      var ids = visiblePanes();
      if (ids[n - 1]) focusPane(ids[n - 1]); else say(t(ids.length ? "app.msg.noPane" : "app.msg.noPanes", { n: n }));
      return;
    }
    n = keys.matches(e, "project-n");
    if (n) {
      e.preventDefault();
      var list = projects();
      if (list[n - 1]) focusProject(list[n - 1].id); else say(t("app.msg.noProjectN", { n: n }));
      return;
    }

    for (i = 0; i < ALIASES.length; i++) {
      if (keys.matchesCombo(e, ALIASES[i][0])) { e.preventDefault(); run(ALIASES[i][1]); return; }
    }
    if (e.key === "F6" && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); moveRegion(e.shiftKey ? -1 : 1); }
  }

  function sessionMenu(id) {
    var s = mock.sessionById[id];
    if (!s) return [];
    var open = visiblePanes().indexOf(id) >= 0;
    var items = [
      { label: t(open ? "cmd.focus-pane" : "cmd.open-pane"), shortcut: "key:open", onSelect: function () { openPane(id); } },
      { label: t("cmd.interrupt"), disabled: !coreOk(), onSelect: function () { interrupt(id); } }
    ];
    if (s.kind === "harness") items.splice(1, 0, { type: "checkbox", checked: zoomId() === id, label: t("cmd.activity"), shortcut: "key:activity", onSelect: function () { showActivity(id); } });
    if (open) items.push({ label: t("cmd.detach"), onSelect: function () { detachPane(id); } });
    items.push(SEP, { label: t("cmd.end-session"), danger: true, disabled: !coreOk(), onSelect: function () { endSession(id); } });
    return items;
  }
  function projectMenu(id) {
    return [
      { label: t("cmd.focus-project"), disabled: id === focusedId(), onSelect: function () { focusProject(id); } },
      { label: t("cmd.board"), disabled: !coreOk(), onSelect: function () { focusProject(id, true); run("board"); } },
      SEP, mi("add-project")
    ];
  }
  function attr(e, selector, name) {
    var n = e.target.closest ? e.target.closest(selector) : null;
    return n ? n.getAttribute(name) : null;
  }

  function bindContextMenus() {
    ui.contextMenu(PANELS.p1.body, function (e) { var id = attr(e, '[role="option"]', "data-value"); return id ? projectMenu(id) : null; });
    ui.contextMenu(PANELS.p2.body, function (e) {
      var id = attr(e, '[role="treeitem"]', "data-value");
      return !id ? null : mock.sessionById[id] ? sessionMenu(id) : projectMenu(id);
    });
    ui.contextMenu(el.graph, function (e) {
      var node = attr(e, "[data-node]", "data-node");
      if (node) return sessionMenu(node);
      var orch = attr(e, "[data-orch]", "data-orch");
      return orch ? projectMenu(orch) : null;
    });
    ui.contextMenu(el.strip, function (e) {
      var id = e.target.closest(".pane__header") ? attr(e, ".pane", "data-pane") : null;
      return id ? paneMenu(id) : null;
    });
    Object.keys(PANELS).forEach(function (k) {
      var side = k === "p1" || k === "p2" ? "left" : "right";
      ui.contextMenu(PANELS[k].el.querySelector(".panel__header"), function () {
        return [
          { label: t(layout.panelCollapsed[k] ? "app.panel.expand" : "app.panel.collapse"), shortcut: "key:panel-n:" + PANELS[k].n, onSelect: function () { togglePanel(k); } },
          { label: t("app.panel.collapseRail"), shortcut: "key:rail-" + side, onSelect: function () { toggleRail(side, true); } }
        ];
      });
    });
  }

  function onClick(e) {
    var node = e.target.closest ? e.target : null;
    if (!node) return;
    var hit;
    if ((hit = node.closest("[aria-disabled='true']")) && hit.matches("button")) {
      var blocked = hit.getAttribute("data-cmd");
      if (blocked && commands[blocked]) say(t(commands[blocked].why || "app.msg.unavailable"));
      e.preventDefault();
      return;
    }
    if ((hit = node.closest("[data-cmd]"))) { run(hit.getAttribute("data-cmd")); return; }
    if ((hit = node.closest("[data-win]"))) {
      var act = hit.getAttribute("data-win");
      if (act === "close") setWindowState("closed");
      else if (act === "minimize") setWindowState("minimized");
      else zoomWindow();
      return;
    }
    if ((hit = node.closest("[data-reveal]"))) { revealPanel(hit.getAttribute("data-reveal")); return; }
    if ((hit = node.closest("[data-node]"))) { openPane(hit.getAttribute("data-node")); return; }
    if ((hit = node.closest("[data-orch]"))) {
      var pid = hit.getAttribute("data-orch");
      if (pid === focusedId()) run("board");
      else { focusProject(pid); var root = el.graph.querySelector('[data-orch="' + pid + '"]'); if (root) root.focus(); }
      return;
    }
    if (node.closest("[data-more-projects]") || node.closest("[data-switch-project]")) { openPalette({ projectsOnly: true, placeholder: t("menu.switchProject") }); return; }
    if ((hit = node.closest("[data-pane-act]"))) {
      var id = hit.closest(".pane").getAttribute("data-pane");
      var what = hit.getAttribute("data-pane-act");
      if (what === "detach") detachPane(id);
      else if (what === "interrupt") interrupt(id);
      else if (what === "restart") restartSession(id);
      else if (what === "live") { delete jumped[id]; keepFocus(renderStrip); var term = paneTarget(id); if (term) term.focus(); }
      else if (what === "clear") { cleared[id] = true; keepFocus(renderStrip); say(t("app.msg.cleared", { name: paneInfo(id).name })); }
      return;
    }
    if (node.closest("[data-retry]")) { startRetry(); return; }
    if ((hit = node.closest("[data-act]"))) { hook("act", hit.getAttribute("data-act"), hit); return; }
    if ((hit = node.closest("[data-dismiss]"))) {
      if (hit.getAttribute("data-dismiss") === "crash") crashRecovered = false; else updateDismissed = true;
      renderBanners();
      el.stage.focus();
      return;
    }
    if (node.closest("[data-show-update]")) { updateDismissed = false; renderBanners(); }
  }

  function simulateItems() {
    return [
      { label: t("app.sim.crash"), onSelect: function () {
        saveLayout();
        el.window.hidden = true;
        setTimeout(function () {
          layout = loadLayout();
          /* Two running sessions did not survive; their panes show the exited state. */
          crashEnded = mock.sessions.filter(function (x) { return x.status === "running"; }).slice(1, 3);
          crashEnded.forEach(function (x) { x.status = "error"; x.streaming = false; });
          crashRecovered = true;
          el.window.hidden = false;
          renderAll();
          el.stage.focus();
        }, 700);
      } },
      { label: t("app.sim.update"), onSelect: function () { updateReady = true; updateDismissed = false; renderBanners(); renderStatusbar(); say(t("app.msg.updated")); } },
      { type: "checkbox", label: t("app.sim.reject"), checked: rejectNext, onSelect: function () { rejectNext = !rejectNext; say(t(rejectNext ? "app.msg.rejectArmed" : "app.msg.rejectOff")); } },
      SEP,
      { label: t("app.sim.resetLayout"), onSelect: function () {
        try {
          localStorage.removeItem(STORE_KEY);
          localStorage.removeItem(DATA_KEY);
          Object.keys(SPLIT_KEYS).forEach(function (k) { localStorage.removeItem(SPLIT_KEYS[k]); });
        } catch (e) { /* storage unavailable */ }
        global.location.reload();
      } }
    ];
  }

  /** Read-only deep links: #/project/<id> and #/session/<id>. */
  function readHash() {
    var m = /^#\/(project|session)\/([\w-]+)$/.exec(global.location.hash || "");
    if (!m || !hasProjects()) return;
    if (m[1] === "project" && mock.projectById[m[2]]) focusProject(m[2]);
    if (m[1] === "session" && mock.sessionById[m[2]]) openPane(m[2]);
  }

  /* ------------------------------------------------------------------------
     12. Start
     ------------------------------------------------------------------------ */
  function relabelSplitters() {
    [[rails.left.sep, "app.split.railLeft"], [rails.right.sep, "app.split.railRight"], [el.graphSep, "app.split.graph"], [rails.left.vsep, "app.split.p1"], [rails.right.vsep, "app.split.p3"]].forEach(function (pair) {
      if (pair[0].hasAttribute("role")) pair[0].setAttribute("aria-label", t("splitter.label", { name: t(pair[1]) }));
    });
  }

  function start() {
    layout.openPaneIds = layout.openPaneIds.filter(function (id) { return !!paneInfo(id); });
    mock.projects.forEach(function (p) { if (p.status === "focused" && p.id !== layout.focusedProjectId) p.status = "bg"; });
    mock.projectById[layout.focusedProjectId].status = "focused";

    ui.init(doc);
    el.desktop.setAttribute("data-window-size", layout.windowSize);
    if (el.winSize._talosUi) el.winSize._talosUi.value = layout.windowSize;
    el.winSize.addEventListener("change", function (e) { setWindowSize(e.detail.value); });
    ui.menuButton($("simulate-btn"), simulateItems);

    renderTitlebar();
    initSplitters();
    ui.toolbar(el.stageBar);
    ui.roving(rails.left.bar, "button", { orientation: "vertical", wrap: false });
    ui.roving(rails.right.bar, "button", { orientation: "vertical", wrap: false });
    recomputeAuto();
    renderAll();
    bindContextMenus();
    hook("init");

    doc.addEventListener("keydown", onKeydown);
    doc.addEventListener("click", onClick);
    el.router.addEventListener("submit", function (e) { e.preventDefault(); hook("routerSubmit"); });
    el.titlebar.addEventListener("dblclick", function (e) { if (e.target.closest("[data-drag]")) zoomWindow(); });
    el.strip.addEventListener("focusin", function (e) {
      var pane = e.target.closest(".pane");
      if (pane) setFocusedPane(pane.getAttribute("data-pane"));
    });

    /* Panel headers toggle through components.js; mirror that into the layout. */
    doc.addEventListener("talos:panel-toggle", function (e) {
      if (syncing) return;
      var key = e.target.getAttribute("data-panel");
      if (!key || !(key in layout.panelCollapsed)) return;
      togglePanel(key, !e.detail.expanded);   /* through mutate(), so it can be undone */
    });

    doc.addEventListener("talos:settings-change", function (e) {
      var k = e.detail && e.detail.key;
      if (k === "toolbar") return;
      if (k === "state" || k === "reset") {
        stopRetry();
        if (st() === "success" && layout.routerQueue.length) flushQueue();
      }
      if (k === "platform" || k === "state" || k === "reset" || k === "system") renderTitlebar();
      keepFocus(renderAll);
    });
    doc.addEventListener("talos:l10n-change", function () {
      renderTitlebar();
      relabelSplitters();
      keepFocus(renderAll);
    });

    if ("ResizeObserver" in global) {
      new ResizeObserver(function () {
        var p = focusedProject();
        if (p && lastDock !== null && !isSlim() && dockFit(p).key !== lastDock) keepFocus(renderGraph);
      }).observe(el.stage);
      new ResizeObserver(function () {
        if (el.window.hidden || !el.window.clientWidth) return;   /* minimized or closed: keep sizes as they are */
        recomputeAuto();
        ["left", "right"].forEach(function (side) {
          if (railCollapsed(side)) return;
          split[side].refresh();
          var first = rails[side].first;
          if (split[first] && !rails[side].vsep.hidden) split[first].refresh();
        });
      }).observe(el.window);
    }
    global.addEventListener("hashchange", readHash);
    readHash();

    if (st() === "success" && layout.routerQueue.length) flushQueue();
    if (hadSavedLayout) say(t("app.status.layoutRestored"));
  }

  Talos.app = {
    run: run,
    commands: commands,
    get layout() { return clone(layout); },
    openPane: openPane,
    focusProject: focusProject,
    undoDepth: function () { return undoStack.length; },
    rejectNext: function () { rejectNext = true; }      /* same as Simulate > Core Rejects the Next Change */
  };

  /* What the screen modules (js/screens/*.js) build on. */
  Talos.shell = {
    el: el, PANELS: PANELS, rails: rails, data: data, SEP: SEP, STATUS_OF: STATUS_OF, NETWORKED: NETWORKED,
    get layout() { return layout; },
    st: st, isMac: isMac, coreOk: coreOk, hasProjects: hasProjects, projects: projects, inWorkspace: inWorkspace,
    focusedProject: focusedProject, focusedId: focusedId, folderDenied: folderDenied, sessionsOf: sessionsOf,
    shownStatus: shownStatus, waitingForNetwork: waitingForNetwork, counts: counts, pendingApprovals: pendingApprovals,
    paneInfo: paneInfo, visiblePanes: visiblePanes, focusedPaneId: focusedPaneId, isSlim: isSlim, railCollapsed: railCollapsed,
    signalsHtml: signalsHtml, signalsLabel: signalsLabel, skeletonRows: skeletonRows, emptyHtml: emptyHtml, cmdButton: cmdButton,
    setCount: setCount, say: say, keepFocus: keepFocus, fixStops: fixStops, dialogShell: dialogShell, shortcutsHtml: shortcutsHtml,
    cmd: cmd, run: run, mi: mi, commands: commands, record: record, mutate: mutate, undo: undo, takeReject: takeReject, emit: emit,
    saveLayout: saveLayout, saveData: saveData, addProjectRecord: addProjectRecord, applyLayout: applyLayout, renderAll: renderAll,
    renderBanners: renderBanners, renderStatusbar: renderStatusbar, renderGraph: renderGraph, renderTitlebar: renderTitlebar,
    openPane: openPane, focusPane: focusPane, detachPane: detachPane, movePaneTo: movePaneTo, endSession: endSession, interrupt: interrupt,
    focusProject: focusProject, addSession: addSession, removeSession: removeSession, openSpawnDialog: openSpawnDialog, paneBase: paneBase, newTerminal: newTerminal,
    togglePanel: togglePanel, revealPanel: revealPanel, openPalette: openPalette, queueRouter: queueRouter, checkUpdates: checkUpdates,
    scopeCounts: scopeCounts, workspaceOf: workspaceOf, projectState: projectState, zoomId: zoomId, showActivity: showActivity, hideActivity: hideActivity,
    showInPane: showInPane, renderStrip: renderStrip, statusGlyph: statusGlyph,
    graphTarget: graphTarget, panelTarget: panelTarget, paneEl: paneEl, sessionMenu: sessionMenu, projectMenu: projectMenu
  };

  /* Screen modules load after this file and register on Talos.screens, so the
     shell starts once the document, and with it every script, has loaded. */
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start);
  else start();
})(window);
