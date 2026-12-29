// SPDX-License-Identifier: Apache-2.0
/* ==========================================================================
   Talos screens: graph (revision 2) and pane strip extras
   --------------------------------------------------------------------------
   Graph        scope card (All / Workspace / Project)
                edges of the tree (project -> agent -> sub-agent), with the
                tree centred over the project in focus
                arrow keys that move by position, Home, End, type a name
                the activity list of one agent (Show Activity)
                motion between layouts and between levels
   Pane strip   pane map (only when the strip overflows), drag a pane by its
                header to reorder

   The tree lays itself out (CSS in screens.css), so nodes are not dragged
   and nothing here stores positions. Every pointer gesture that remains has
   a keyboard equivalent:
     Show Activity button on a node   the command (Shift+Cmd+E), the node's menu
     drag a pane                      Move Pane Left / Right (pane menu and commands)
   ========================================================================== */
(function (global) {
  "use strict";

  var Talos = global.Talos;
  var doc = document;
  var ui = Talos.ui;
  var t = Talos.t;
  var mock = Talos.mock;
  var glyph = Talos.status;
  var i18n = Talos.i18n;
  var esc = ui.esc;
  var px = ui.cssPx;
  var sh = Talos.shell;
  var screens = Talos.screens;

  var SVG = "http://www.w3.org/2000/svg";
  var DRAG_START = 5;        /* px the pointer must travel before a press becomes a drag */
  var TYPE_PAUSE = 600;      /* ms after which typing a name starts over */
  var NAV_KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

  function rtl() { return doc.documentElement.dir === "rtl"; }
  function ms(token) {
    var v = getComputedStyle(doc.documentElement).getPropertyValue(token).trim();
    return /ms$/.test(v) ? parseFloat(v) : /s$/.test(v) ? parseFloat(v) * 1000 : 0;
  }
  function cssValue(token) { return getComputedStyle(doc.documentElement).getPropertyValue(token).trim(); }

  /* ------------------------------------------------------------------------
     Scope card
     ------------------------------------------------------------------------ */
  var SCOPES = ["all", "workspace", "project"];

  function topHtml(p) {
    var scope = sh.layout.scopeMode;
    var c = sh.scopeCounts(scope);
    var ws = sh.workspaceOf(p);
    function count(kind, status, n, labelKey, act) {
      return '<button type="button" class="scope__count scope__count--' + kind + (n ? "" : " is-zero") + '" data-act="' + act + '" data-fk="scope:' + kind + '" aria-label="' + esc(t(labelKey + ".full", { count: n })) + '">' +
        '<span class="scope__num" data-no-l10n>' + glyph(status) + esc(i18n.formatNumber(n)) + '</span><span class="scope__label">' + esc(t(labelKey)) + "</span></button>";
    }
    return '<div class="graph__top"><span class="grow"></span>' +
      '<section class="scope" aria-label="' + esc(t("app.scope.label")) + '">' +
      '<div class="segmented" role="radiogroup" aria-label="' + esc(t("menu.scope")) + '" data-ui="segmented" id="scope-mode">' +
      SCOPES.map(function (v) {
        return '<button type="button" class="segmented__option" role="radio" aria-checked="' + (v === scope ? "true" : "false") + '" data-value="' + v + '" data-fk="scope:' + v + '"' +
          (v === "workspace" && ws ? ' data-tooltip="' + esc(t("app.scope.workspaceTip", { name: ws.name })) + '"' : "") + ">" + esc(t("menu.scope." + v)) + "</button>";
      }).join("") + "</div>" +
      '<div class="scope__counts" role="toolbar" aria-label="' + esc(t("app.scope.counts", { scope: scope === "workspace" && ws ? t("app.scope.workspaceTip", { name: ws.name }) : t("menu.scope." + scope) })) + '">' +
      count("attention", "waiting", c.approvals, "app.scope.approvals", "scope-approvals") +
      count("running", "running", c.running, "app.scope.running", "scope-running") +
      count("done", "done", c.done, "app.scope.done", "scope-done") + "</div></section></div>";
  }

  screens.acts["scope-approvals"] = function () {
    sh.revealPanel("p4");
    var card = sh.PANELS.p4.body.querySelector(".approval");
    if (card) card.focus(); else sh.say(t("app.msg.noApprovals"));
  };
  screens.acts["scope-running"] = function () { screens.focusRunning(sh.layout.scopeMode === "project" ? "current" : "all"); };
  screens.acts["scope-done"] = function () {
    sh.run("board");
    if (screens.focusColumn) screens.focusColumn(sh.focusedId(), "done");
  };

  /* ------------------------------------------------------------------------
     Tree placement and edges (full graph)
     The tree is laid out by CSS. Here it is slid sideways until it sits over
     the project in focus, as far as the canvas allows, and the edges are
     drawn from what the browser measured.
     ------------------------------------------------------------------------ */
  /** Box of a node inside the scroll area, from layout offsets: unlike
      getBoundingClientRect it is not disturbed by a node that is still gliding. */
  function box(node, scroll) {
    if (!node) return null;
    var x = 0;
    var y = 0;
    for (var n = node; n && n !== scroll; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
    return { left: x, top: y, width: node.offsetWidth, height: node.offsetHeight };
  }

  /** Slides the tree over the project in focus; returns the distance in px. */
  function centreTree(scroll) {
    var canvas = scroll.querySelector(".graph__canvas");
    var tree = canvas && canvas.querySelector(".gtree");
    var root = canvas && canvas.querySelector('.graph__dock [aria-current="true"]');
    if (!tree || !root) return 0;
    var c = box(canvas, scroll);
    var pad = px("--dock-pad");
    var tr = box(tree, scroll);
    var rr = box(root, scroll);
    var want = rr.left + rr.width / 2 - (tr.left + tr.width / 2);
    var min = c.left + pad - tr.left;
    var max = c.left + c.width - pad - (tr.left + tr.width);
    var dx = min > max ? 0 : Math.round(Math.max(min, Math.min(max, want)));
    tree.style.setProperty("--tree-shift", dx + "px");
    return dx;
  }

  function drawEdges() {
    var scroll = sh.el.graph.querySelector(".graph__scroll");
    var svg = scroll && scroll.querySelector(".graph__edges");
    var p = sh.focusedProject();
    if (!svg || !p) return;
    var shift = centreTree(scroll);
    svg.style.setProperty("--w", scroll.scrollWidth + "px");
    svg.style.setProperty("--h", scroll.scrollHeight + "px");
    /* The SVG starts at the leading edge of the scrolled content; in RTL that edge is on the right. */
    var base = { left: rtl() ? scroll.clientWidth - scroll.scrollWidth : 0, top: 0 };
    var root = scroll.querySelector('.graph__dock [data-orch="' + p.id + '"]');
    function rect(node, inTree) {
      var r = box(node, scroll);
      if (r) { r.left += (inTree ? shift : 0) - base.left; r.top -= base.top; }
      return r;
    }
    function path(from, to, live) {
      if (!from || !to) return "";
      var ax = from.left + from.width / 2;
      var bx = to.left + to.width / 2;
      var up = to.top < from.top;                                   /* the child sits above its parent when the tree grows upward */
      var ay = up ? from.top : from.top + from.height;
      var by = up ? to.top + to.height : to.top;
      var my = (ay + by) / 2;
      return '<path class="graph__edge' + (live ? " graph__edge--live" : "") + '" d="M' + ax + " " + ay + "C" + ax + " " + my + " " + bx + " " + my + " " + bx + " " + by + '"/>';
    }
    var html = "";
    sh.sessionsOf(p.id).forEach(function (s) {
      if (s.kind === "ghostty") return;                             /* terminals belong to the person, not to the orchestrator */
      var node = scroll.querySelector('[data-node="' + s.id + '"]');
      var parent = s.parentId ? scroll.querySelector('[data-node="' + s.parentId + '"]') : null;
      var live = s.streaming && sh.shownStatus(s) === "running" && !sh.waitingForNetwork(s);
      html += path(parent ? rect(parent, true) : rect(root, false), rect(node, true), live);
    });
    svg.innerHTML = html;
  }

  /* ------------------------------------------------------------------------
     Motion
     A node that exists before and after a change glides to its new place;
     a new view fades in. Durations and easing are tokens, so reduced motion
     (0ms) turns all of it off.
     ------------------------------------------------------------------------ */
  screens.graphBefore = function (graphEl) {
    var map = {};
    if (!ms("--duration-slow") || !graphEl.animate) return map;
    graphEl.querySelectorAll(".node[data-fk]").forEach(function (n) {
      if (n.offsetParent !== null) map[n.getAttribute("data-fk")] = n.getBoundingClientRect();
    });
    return map;
  };
  function glide(graphEl, before) {
    var d = ms("--duration-slow");
    if (!d || !before || !graphEl.animate) return;
    var ease = cssValue("--ease-standard") || "ease";
    var moved = 0;
    graphEl.querySelectorAll(".node[data-fk]").forEach(function (n) {
      var was = before[n.getAttribute("data-fk")];
      var host = n.closest(".gnode") || n;
      if (!was) { if (Object.keys(before).length) host.animate([{ opacity: 0 }, { opacity: 1 }], { duration: d, easing: ease }); return; }
      var now = n.getBoundingClientRect();
      var dx = was.left - now.left;
      var dy = was.top - now.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      moved++;
      host.animate([{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }], { duration: d, easing: ease });
    });
    var svg = graphEl.querySelector(".graph__edges");
    if (svg && moved) svg.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], { duration: d, easing: "linear" });
  }

  /* ------------------------------------------------------------------------
     Keyboard
     The tree and the dock are one Tab stop each. Arrow keys go to the nearest
     item in that direction, across both. Home and End go to the first and
     last node; typing the start of a name goes to that node.
     ------------------------------------------------------------------------ */
  function groups() {
    return Array.prototype.slice.call(sh.el.graph.querySelectorAll(".gtree, .graph__dock, .graph__foot"));
  }
  function itemsOf(group) { return Array.prototype.slice.call(group.querySelectorAll(".node, :scope > button")); }
  function groupOf(item) { return item.closest(".gtree, .graph__dock, .graph__foot"); }
  function setStop(group, item) { itemsOf(group).forEach(function (n) { n.tabIndex = n === item ? 0 : -1; }); }
  function isItem(target) {
    var item = target.closest ? target.closest(".node, .graph__dock > button") : null;
    return item && sh.el.graph.contains(item) ? item : null;
  }

  function nearest(from, dir) {
    var a = from.getBoundingClientRect();
    var ax = a.left + a.width / 2;
    var ay = a.top + a.height / 2;
    var best = null;
    var bestScore = Infinity;
    var loose = null;
    var looseScore = Infinity;
    groups().forEach(function (g) {
      itemsOf(g).forEach(function (n) {
        if (n === from) return;
        var b = n.getBoundingClientRect();
        var dx = b.left + b.width / 2 - ax;
        var dy = b.top + b.height / 2 - ay;
        var along = dx * dir[0] + dy * dir[1];
        var across = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]);
        if (along < 8) return;                               /* only what lies in that direction */
        var score = along + across * 2;
        if (across <= along * 2) { if (score < bestScore) { bestScore = score; best = n; } }
        else if (score < looseScore) { looseScore = score; loose = n; }
      });
    });
    /* Nothing straight ahead: take the closest item on that side, so no node is a dead end.
       Only across rows (up and down); sideways it would jump between levels. */
    return best || (dir[0] === 0 ? loose : null);
  }

  var typed = { text: "", at: 0 };
  function typeAhead(item, ch) {
    var now = Date.now();
    typed.text = now - typed.at > TYPE_PAUSE ? ch : typed.text + ch;
    typed.at = now;
    var all = [];
    groups().forEach(function (g) { all = all.concat(itemsOf(g).filter(function (n) { return n.classList.contains("node"); })); });
    var start = all.indexOf(item);
    /* One letter repeated walks through the matches; a longer run narrows from the current node. */
    var from = typed.text.length === 1 ? start + 1 : start;
    for (var i = 0; i < all.length; i++) {
      var n = all[(from + i + all.length) % all.length];
      var name = (n.querySelector(".node__name") || n).textContent.trim().toLowerCase();
      if (name.indexOf(typed.text) === 0) { n.focus(); return true; }
    }
    return false;
  }

  function onGraphKey(e) {
    if (e.key === "Escape" && sh.zoomId() && !e.defaultPrevented && !ui.menu.isOpen()) { e.preventDefault(); sh.hideActivity(); return; }
    var item = isItem(e.target);
    if (!item || e.metaKey || e.ctrlKey || e.altKey) return;
    var dir = NAV_KEYS[e.key];
    var group = groupOf(item);
    var list = itemsOf(group);
    var next = dir ? nearest(item, dir) : e.key === "Home" ? list[0] : e.key === "End" ? list[list.length - 1] : null;
    if (!dir && !next) {
      if (e.key.length === 1 && e.key !== " " && typeAhead(item, e.key.toLowerCase())) e.preventDefault();
      return;
    }
    e.preventDefault();
    if (next) next.focus();
  }

  /* ------------------------------------------------------------------------
     Activity of one agent
     A virtualized listbox like the Event Bus: only the visible rows are in
     the DOM, focus stays on the list, the active row is aria-activedescendant.
     ------------------------------------------------------------------------ */
  var PARTIAL_ACTIONS = 12;
  var act = { id: null, rows: [], active: 0, frame: 0 };

  function actionRows(s) {
    var rows = mock.actions[s.id] || [];
    return sh.st() === "partial" ? rows.slice(0, PARTIAL_ACTIONS) : rows;
  }
  function actionHtml(a, i, total) {
    var kind = t("app.activity.kind." + a.kind);
    var result = t("status." + a.result);
    var time = i18n.formatTime(new Date(a.at));
    return '<div class="event event--action" role="option" id="act-' + a.id + '" data-index="' + i + '" aria-selected="' + (i === act.active ? "true" : "false") + '" aria-posinset="' + (i + 1) + '" aria-setsize="' + total + '" style="--i:' + i + '"' +
      ' aria-label="' + esc(kind + ": " + a.detail + ". " + result + ". " + time) + '">' + glyph(a.result) +
      '<span class="event__text"><span class="event__who"><span class="truncate grow">' + esc(kind) + '</span><span class="event__when" data-no-l10n>' + esc(time) + "</span></span>" +
      '<span class="event__msg" data-no-l10n title="' + esc(a.detail) + '">' + esc(a.detail) + "</span></span></div>";
  }
  function drawActions() {
    var list = doc.getElementById("activity-list");
    if (!list) return;
    var rows = act.rows;
    var rowH = px("--event-row-h");
    var first = Math.max(0, Math.floor(list.scrollTop / rowH) - 6);
    var last = Math.min(rows.length, Math.ceil((list.scrollTop + list.clientHeight) / rowH) + 6);
    var html = "";
    for (var i = first; i < last; i++) html += actionHtml(rows[i], i, rows.length);
    var spacer = list.firstElementChild;
    spacer.style.setProperty("--n", rows.length);
    spacer.innerHTML = html;
    if (rows[act.active]) list.setAttribute("aria-activedescendant", "act-" + rows[act.active].id);
    else list.removeAttribute("aria-activedescendant");
  }
  function setAction(i, reveal) {
    var list = doc.getElementById("activity-list");
    if (!list || !act.rows.length) return;
    act.active = Math.max(0, Math.min(act.rows.length - 1, i));
    if (reveal) {
      var rowH = px("--event-row-h");
      var top = act.active * rowH;
      if (top < list.scrollTop) list.scrollTop = top;
      else if (top + rowH > list.scrollTop + list.clientHeight) list.scrollTop = top + rowH - list.clientHeight;
    }
    drawActions();
  }
  function showAction() {
    var a = act.rows[act.active];
    if (a) sh.showInPane(act.id, a);
  }

  function buildActivity(box) {
    var s = mock.sessionById[box.getAttribute("data-session")];
    if (!s) return;
    if (act.id !== s.id) { act.id = s.id; act.active = 0; }
    act.rows = s.hooks ? actionRows(s) : [];
    if (act.active >= act.rows.length) act.active = Math.max(0, act.rows.length - 1);
    var head = '<div class="activity__head"><h2 class="caps" id="activity-h">' + esc(t("app.activity")) + "</h2>" +
      (act.rows.length ? '<span class="badge badge--count" data-no-l10n aria-label="' + esc(t("app.activity.count", { count: act.rows.length })) + '">' + esc(i18n.formatNumber(act.rows.length)) + "</span>" : "") + "</div>";
    if (!s.hooks) {
      box.innerHTML = head + '<div class="activity__empty">' + sh.emptyHtml({ icon: "terminal", title: t("app.activity.nohooks.title"), desc: t("app.activity.nohooks.desc") }) + "</div>";
      return;
    }
    if (!act.rows.length) {
      box.innerHTML = head + '<div class="activity__empty">' + sh.emptyHtml({ icon: "activity", title: t("app.activity.empty.title"), desc: t("app.activity.empty.desc") }) + "</div>";
      return;
    }
    box.innerHTML = head +
      (sh.st() === "error" ? '<p class="activity__note" role="status">' + Talos.icon("plug", { size: "sm" }) + "<span>" + esc(t("app.activity.paused")) + "</span></p>" : "") +
      '<div class="vlist" id="activity-list" role="listbox" tabindex="0" data-fk="g:activity" aria-label="' + esc(t("app.activity.list", { name: s.name })) + '"><div class="vlist__spacer"></div></div>' +
      (sh.st() === "partial" ? '<p class="activity__note" role="status"><span class="spinner spinner--sm" aria-hidden="true"></span><span>' + esc(t("app.activity.partial", { count: act.rows.length })) + "</span></p>" : "");
    var list = box.querySelector("#activity-list");
    list.addEventListener("scroll", function () {
      if (!act.frame) act.frame = requestAnimationFrame(function () { act.frame = 0; drawActions(); });
    });
    list.addEventListener("click", function (e) {
      var row = e.target.closest(".event");
      if (!row) return;
      setAction(+row.getAttribute("data-index"));
      showAction();
    });
    list.addEventListener("keydown", function (e) {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      var page = Math.max(1, Math.floor(list.clientHeight / px("--event-row-h")) - 1);
      var next = e.key === "ArrowDown" ? act.active + 1 : e.key === "ArrowUp" ? act.active - 1 : e.key === "Home" ? 0 : e.key === "End" ? act.rows.length - 1 :
        e.key === "PageDown" ? act.active + page : e.key === "PageUp" ? act.active - page : null;
      if (next !== null) { e.preventDefault(); setAction(next, true); return; }
      if (e.key === "Enter") { e.preventDefault(); showAction(); }
    });
    ui.contextMenu(list, function (e) {
      var row = e.target.closest ? e.target.closest(".event") : null;
      if (row) setAction(+row.getAttribute("data-index"));
      var a = act.rows[act.active];
      return !a ? null : [
        { label: t("app.activity.show"), shortcut: "key:open", onSelect: showAction },
        { label: t("app.activity.copy"), onSelect: function () { screens.copy(a.detail, t("app.activity.detail")); } }
      ];
    });
    drawActions();
    setAction(act.active, true);
  }

  screens.acts["node-activity"] = function (hit) { sh.showActivity(hit.getAttribute("data-id")); };
  screens.acts["activity-back"] = function () { sh.hideActivity(); };

  /* ------------------------------------------------------------------------
     After every render of the graph
     ------------------------------------------------------------------------ */
  screens.graph = function (graphEl, info) {
    var p = info.project;
    if (screens.routerRefresh) screens.routerRefresh();          /* the !command target line names the focused project */
    ui.init(graphEl);                                            /* tooltips on the nodes' buttons */
    if (!p || sh.st() === "loading") return;

    if (!info.slim) {
      graphEl.insertAdjacentHTML("afterbegin", topHtml(p));
      ui.init(graphEl.querySelector(".graph__top"));
      ui.toolbar(graphEl.querySelector(".scope__counts"));
      graphEl.querySelector("#scope-mode").addEventListener("change", function (e) {
        sh.layout.scopeMode = e.detail.value;
        sh.saveLayout();
        sh.renderStatusbar();
        sh.keepFocus(sh.renderGraph);
      });
      var scroll = graphEl.querySelector(".graph__scroll");
      if (scroll) {
        var svg = doc.createElementNS(SVG, "svg");
        svg.setAttribute("class", "graph__edges");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("focusable", "false");
        scroll.insertBefore(svg, scroll.firstChild);
        drawEdges();
      }
    }
    var box = graphEl.querySelector("#activity");
    if (box) buildActivity(box);

    groups().forEach(function (g) {
      var list = itemsOf(g);
      setStop(g, g.querySelector(".node--lead") || g.querySelector(".is-pane-focused") || g.querySelector('[aria-current="true"]') || list[0]);
    });
    if (info.change) {
      graphEl.classList.remove("is-entering");
      void graphEl.offsetWidth;                                  /* restart the animation */
      graphEl.classList.add("is-entering");
    } else glide(graphEl, info.before);
  };

  /* ------------------------------------------------------------------------
     Pane map: one chip per open pane, shown only when the strip scrolls
     ------------------------------------------------------------------------ */
  var mapKey = "";

  screens.paneMap = function () {
    var map = sh.el.paneMap;
    var strip = sh.el.strip;
    var ids = sh.visiblePanes();
    var overflow = !sh.el.stripWrap.hidden && ids.length > 1 && strip.scrollWidth > strip.clientWidth + 1;
    var focused = sh.focusedPaneId();
    var key = !overflow ? "" : ids.map(function (id) { var i = sh.paneInfo(id); return id + ":" + (i.session ? sh.shownStatus(i.session) : "") + ":" + i.name; }).join("|") + "#" + focused + "#" + i18n.isPseudo();
    if (key === mapKey) return;
    mapKey = key;
    if (!overflow) { map.hidden = true; map.innerHTML = ""; return; }
    sh.keepFocus(function () {
      map.hidden = false;
      map.innerHTML = ids.map(function (id, i) {
        var info = sh.paneInfo(id);
        var kind = info.session ? sh.shownStatus(info.session) : null;
        return '<button type="button" class="panemap__chip" data-pane-chip="' + id + '" data-fk="pm:' + id + '"' + (id === focused ? ' aria-current="true"' : "") + ">" +
          '<span class="badge badge--solid badge--count" data-no-l10n><span class="sr-only">' + esc(t("app.pane.number")) + " </span>" + (i + 1) + "</span>" +
          (kind ? glyph(kind, t("status." + kind)) : Talos.icon("board", { size: "sm" })) + '<span class="truncate" data-no-l10n>' + esc(info.name) + "</span></button>";
      }).join("");
      var stop = map.querySelector('[aria-current="true"]') || map.firstElementChild;
      map.querySelectorAll("button").forEach(function (b) { b.tabIndex = b === stop ? 0 : -1; });
    });
  };
  screens.strip = function () { mapKey = "\u0000"; screens.paneMap(); };

  /* ------------------------------------------------------------------------
     Drag a pane by its header to reorder
     ------------------------------------------------------------------------ */
  var paneDrag = null;
  var swallowClick = false;

  function dropIndex(pane, x) {
    var others = Array.prototype.slice.call(sh.el.strip.querySelectorAll(".pane")).filter(function (n) { return n !== pane; });
    var n = 0;
    others.forEach(function (o) {
      var r = o.getBoundingClientRect();
      var mid = r.left + r.width / 2;
      if (rtl() ? x < mid : x > mid) n++;
    });
    return { index: n, others: others };
  }
  function clearDrop() {
    sh.el.strip.querySelectorAll(".is-drop-before, .is-drop-after").forEach(function (n) { n.classList.remove("is-drop-before", "is-drop-after"); });
  }
  function endPaneDrag(commit, x) {
    var d = paneDrag;
    paneDrag = null;
    if (!d) return;
    doc.removeEventListener("keydown", onPaneDragKey, true);
    clearDrop();
    d.pane.classList.remove("is-dragging");
    if (!d.moved) return;
    swallowClick = true;
    setTimeout(function () { swallowClick = false; }, 0);
    if (commit) sh.movePaneTo(d.id, dropIndex(d.pane, x).index);
  }
  function onPaneDragKey(e) {
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    endPaneDrag(false);
    sh.say(t("app.msg.dragCancelled"));
  }
  function onPaneDown(e) {
    if (e.button !== 0 || !e.isPrimary) return;
    var header = e.target.closest ? e.target.closest(".pane__header") : null;
    if (!header || e.target.closest("button")) return;
    var pane = header.closest(".pane");
    if (sh.visiblePanes().length < 2) return;
    paneDrag = { pane: pane, header: header, id: pane.getAttribute("data-pane"), pointer: e.pointerId, x0: e.clientX, moved: false };
  }
  function onPaneMove(e) {
    var d = paneDrag;
    if (!d || e.pointerId !== d.pointer) return;
    if (!d.moved) {
      if (Math.abs(e.clientX - d.x0) < DRAG_START * 2) return;
      d.moved = true;
      d.pane.classList.add("is-dragging");
      try { d.header.setPointerCapture(d.pointer); } catch (err) { /* pointer already gone */ }
      doc.addEventListener("keydown", onPaneDragKey, true);
    }
    var hit = dropIndex(d.pane, e.clientX);
    clearDrop();
    var all = sh.visiblePanes();
    if (hit.index === all.indexOf(d.id)) return;                 /* dropping here changes nothing */
    if (hit.index < hit.others.length) hit.others[hit.index].classList.add("is-drop-before");
    else hit.others[hit.others.length - 1].classList.add("is-drop-after");
    /* Keep the pointer's neighbourhood in view while dragging across a long strip. */
    var r = sh.el.strip.getBoundingClientRect();
    if (e.clientX > r.right - 48) sh.el.strip.scrollLeft += 24;
    else if (e.clientX < r.left + 48) sh.el.strip.scrollLeft -= 24;
  }

  screens.inits.push(function () {
    var graph = sh.el.graph;
    var strip = sh.el.strip;
    var map = sh.el.paneMap;
    graph.addEventListener("keydown", onGraphKey);
    graph.addEventListener("focusin", function (e) {
      var item = isItem(e.target);
      if (!item) return;
      setStop(groupOf(item), item);
      item.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    graph.addEventListener("animationend", function (e) { if (e.target.parentNode === graph) graph.classList.remove("is-entering"); });
    /* Capture phase: the click that ends a drag must not open a pane. */
    strip.addEventListener("click", function (e) {
      if (!swallowClick) return;
      e.stopPropagation();
      e.preventDefault();
    }, true);

    strip.addEventListener("pointerdown", onPaneDown);
    strip.addEventListener("pointermove", onPaneMove);
    strip.addEventListener("pointerup", function (e) { if (paneDrag && e.pointerId === paneDrag.pointer) endPaneDrag(true, e.clientX); });
    strip.addEventListener("pointercancel", function () { endPaneDrag(false); });
    strip.addEventListener("focusin", function () { setTimeout(screens.paneMap, 0); });

    ui.toolbar(map);
    map.addEventListener("click", function (e) {
      var chip = e.target.closest("[data-pane-chip]");
      if (chip) sh.focusPane(chip.getAttribute("data-pane-chip"));
    });

    if ("ResizeObserver" in global) {
      new ResizeObserver(function () { drawEdges(); drawActions(); }).observe(graph);
      new ResizeObserver(function () { screens.paneMap(); }).observe(strip);
    }
    doc.addEventListener("talos:settings-change", function () { setTimeout(function () { drawEdges(); drawActions(); screens.paneMap(); }, 0); });
  });
})(window);
