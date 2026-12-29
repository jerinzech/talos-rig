/* ==========================================================================
   Talos screens: graph and pane strip extras (phase 3)
   --------------------------------------------------------------------------
   Full graph   edges (orchestrator -> harness -> subagent), node dragging,
                Reset Layout, arrow keys that move by position, scope card
   Pane strip   pane map (only when the strip overflows), drag a pane by its
                header to reorder

   Every pointer gesture has a keyboard equivalent:
     drag a node     Alt+Arrow on the node, or its menu: Move Node
     drag a pane     Move Pane Left / Right (pane menu and commands)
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
  var sh = Talos.shell;
  var screens = Talos.screens;

  var SVG = "http://www.w3.org/2000/svg";
  var DRAG_START = 5;        /* px the pointer must travel before a press becomes a drag */
  var KEY_STEP = 0.05;       /* Alt+Arrow moves a node by this fraction of the canvas */
  var NAV_KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

  function rtl() { return doc.documentElement.dir === "rtl"; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function nodesEl() { return sh.el.graph.querySelector(".graph__nodes"); }

  /* ------------------------------------------------------------------------
     Scope card and Reset Layout
     ------------------------------------------------------------------------ */
  var SCOPES = ["user", "org", "project"];

  function topHtml(p) {
    var scope = sh.layout.scopeMode;
    var c = sh.counts(scope === "project" ? p.id : null);
    var moved = sh.sessionsOf(p.id).some(function (s) { return !!sh.data.nodePos[s.id]; });
    function count(kind, status, n, labelKey, act) {
      return '<button type="button" class="scope__count scope__count--' + kind + (n ? "" : " is-zero") + '" data-act="' + act + '" data-fk="scope:' + kind + '" aria-label="' + esc(t(labelKey + ".full", { count: n })) + '">' +
        '<span class="scope__num" data-no-l10n>' + glyph(status) + esc(i18n.formatNumber(n)) + '</span><span class="scope__label">' + esc(t(labelKey)) + "</span></button>";
    }
    return '<div class="graph__top">' +
      (sh.sessionsOf(p.id).length
        ? '<button type="button" class="btn btn--sm" data-act="reset-layout" data-fk="g:reset"' + (moved ? "" : ' aria-disabled="true"') + ">" + esc(t("app.graph.reset")) + "</button>"
        : "") +
      '<span class="grow"></span>' +
      '<section class="scope" aria-label="' + esc(t("app.scope.label")) + '">' +
      '<div class="segmented" role="radiogroup" aria-label="' + esc(t("menu.scope")) + '" data-ui="segmented" id="scope-mode">' +
      SCOPES.map(function (v) {
        return '<button type="button" class="segmented__option" role="radio" aria-checked="' + (v === scope ? "true" : "false") + '" data-value="' + v + '" data-fk="scope:' + v + '">' + esc(t("menu.scope." + v)) + "</button>";
      }).join("") + "</div>" +
      '<div class="scope__counts" role="toolbar" aria-label="' + esc(t("app.scope.counts", { scope: t("menu.scope." + scope) })) + '">' +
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
     Node positions: drag, Alt+Arrow, Move Node menu, Reset Layout
     Positions are fractions of the canvas, so they survive any window size.
     ------------------------------------------------------------------------ */
  function setPositions(map) {
    Object.keys(map).forEach(function (id) {
      var s = mock.sessionById[id];
      if (!s) return;
      if (!s.home) s.home = clone(s.pos);
      var same = map[id].x === s.home.x && map[id].y === s.home.y;
      s.pos = clone(map[id]);
      if (same) delete sh.data.nodePos[id]; else sh.data.nodePos[id] = clone(map[id]);
    });
    sh.saveData();
    sh.keepFocus(sh.renderGraph);
  }
  /** One undo step for a set of node moves: { id: {x, y} } before and after. */
  function commitMove(label, before, after) {
    setPositions(after);
    sh.record(label, function () { setPositions(before); }, function () { setPositions(after); });
  }

  function clampPos(node, canvas, x, y) {
    var r = canvas.getBoundingClientRect();
    var n = node.getBoundingClientRect();
    var mx = Math.min(0.5, n.width / 2 / r.width);
    var my = Math.min(0.5, n.height / 2 / r.height);
    return { x: Math.round(Math.max(mx, Math.min(1 - mx, x)) * 1000) / 1000, y: Math.round(Math.max(my, Math.min(1 - my, y)) * 1000) / 1000 };
  }

  function nudge(id, dx, dy) {
    var s = mock.sessionById[id];
    var canvas = nodesEl();
    var node = canvas && canvas.querySelector('[data-node="' + id + '"]');
    if (!s || !node) return;
    var next = clampPos(node, canvas, s.pos.x + (rtl() ? -dx : dx) * KEY_STEP, s.pos.y + dy * KEY_STEP);
    if (next.x === s.pos.x && next.y === s.pos.y) { sh.say(t("app.graph.atEdge", { name: s.name })); return; }
    var before = {}; var after = {};
    before[id] = clone(s.pos);
    after[id] = next;
    commitMove(t("app.undo.node", { name: s.name }), before, after);
    sh.say(t("app.graph.moved", { name: s.name }));
  }

  screens.nodeMenu = function (id) {
    if (!nodesEl() || !nodesEl().querySelector('[data-node="' + id + '"]')) return [];
    function item(key, dx, dy, chord) {
      return { label: t("app.graph.move." + key), shortcut: "key:" + chord, onSelect: function () { nudge(id, dx, dy); } };
    }
    return [sh.SEP, { label: t("app.graph.moveNode"), submenu: [item("up", 0, -1, "nudge-up"), item("down", 0, 1, "nudge-down"), item("left", -1, 0, "nudge-left"), item("right", 1, 0, "nudge-right")] }];
  };

  screens.acts["reset-layout"] = function () {
    var p = sh.focusedProject();
    if (!p) return;
    var before = {}; var after = {};
    sh.sessionsOf(p.id).forEach(function (s) {
      if (!sh.data.nodePos[s.id] || !s.home) return;
      before[s.id] = clone(s.pos);
      after[s.id] = clone(s.home);
    });
    if (!Object.keys(before).length) return;
    commitMove(t("app.undo.resetLayout"), before, after);
    sh.say(t("app.graph.resetDone"));
    var btn = sh.el.graph.querySelector('[data-act="reset-layout"]');
    if (btn) btn.focus();
  };

  var drag = null;
  var swallowClick = false;

  function onNodeDown(e) {
    if (e.button !== 0 || !e.isPrimary) return;
    var node = e.target.closest ? e.target.closest(".graph__nodes > .node") : null;
    if (!node) return;
    var r = node.getBoundingClientRect();
    drag = { node: node, id: node.getAttribute("data-node"), pointer: e.pointerId, x0: e.clientX, y0: e.clientY, dx: e.clientX - (r.left + r.width / 2), dy: e.clientY - (r.top + r.height / 2), moved: false, frame: 0 };
  }
  function onNodeMove(e) {
    if (!drag || e.pointerId !== drag.pointer) return;
    if (!drag.moved) {
      if (Math.abs(e.clientX - drag.x0) < DRAG_START && Math.abs(e.clientY - drag.y0) < DRAG_START) return;
      drag.moved = true;
      drag.node.classList.add("is-dragging");
      try { drag.node.setPointerCapture(drag.pointer); } catch (err) { /* pointer already gone */ }
    }
    var canvas = drag.node.parentNode;
    var r = canvas.getBoundingClientRect();
    var cx = e.clientX - drag.dx;
    var cy = e.clientY - drag.dy;
    var pos = clampPos(drag.node, canvas, (rtl() ? r.right - cx : cx - r.left) / r.width, (cy - r.top) / r.height);
    drag.pos = pos;
    drag.node.style.setProperty("--x", pos.x);
    drag.node.style.setProperty("--y", pos.y);
    if (!drag.frame) drag.frame = requestAnimationFrame(function () { if (drag) drag.frame = 0; drawEdges(); });
  }
  function onNodeUp(e) {
    if (!drag || e.pointerId !== drag.pointer) return;
    var d = drag;
    drag = null;
    if (!d.moved) return;
    d.node.classList.remove("is-dragging");
    swallowClick = true;                                   /* a drag is not a click on the node */
    setTimeout(function () { swallowClick = false; }, 0);
    var s = mock.sessionById[d.id];
    if (e.type === "pointercancel" || !d.pos || !s) { sh.keepFocus(sh.renderGraph); return; }
    var before = {}; var after = {};
    before[d.id] = clone(s.pos);
    after[d.id] = d.pos;
    commitMove(t("app.undo.node", { name: s.name }), before, after);
  }

  /* ------------------------------------------------------------------------
     Edges
     ------------------------------------------------------------------------ */
  function drawEdges() {
    var scroll = sh.el.graph.querySelector(".graph__scroll");
    var svg = scroll && scroll.querySelector(".graph__edges");
    var p = sh.focusedProject();
    if (!svg || !p) return;
    svg.style.setProperty("--w", scroll.scrollWidth + "px");
    svg.style.setProperty("--h", scroll.scrollHeight + "px");
    var base = svg.getBoundingClientRect();
    var orch = scroll.querySelector('[data-orch="' + p.id + '"]');
    function rect(node) { return node ? node.getBoundingClientRect() : null; }
    function path(from, to, live) {
      if (!from || !to) return "";
      var ax = from.left + from.width / 2 - base.left;
      var ay = from.top + from.height / 2 - base.top;
      var bx = to.left + to.width / 2 - base.left;
      var by = to.top + to.height / 2 - base.top;
      var d;
      if (Math.abs(by - ay) >= Math.abs(bx - ax) * 0.4) {       /* mostly vertical: leave and arrive on the top or bottom side */
        var up = by < ay;
        ay += (up ? -1 : 1) * from.height / 2;
        by += (up ? 1 : -1) * to.height / 2;
        var my = (ay + by) / 2;
        d = "M" + ax + " " + ay + "C" + ax + " " + my + " " + bx + " " + my + " " + bx + " " + by;
      } else {                                                    /* side by side */
        var right = bx > ax;
        ax += (right ? 1 : -1) * from.width / 2;
        bx += (right ? -1 : 1) * to.width / 2;
        var mx = (ax + bx) / 2;
        d = "M" + ax + " " + ay + "C" + mx + " " + ay + " " + mx + " " + by + " " + bx + " " + by;
      }
      return '<path class="graph__edge' + (live ? " graph__edge--live" : "") + '" d="' + d + '"/>';
    }
    var html = "";
    sh.sessionsOf(p.id).forEach(function (s) {
      if (s.kind === "ghostty") return;                           /* terminals belong to the person, not to the orchestrator */
      var node = scroll.querySelector('[data-node="' + s.id + '"]');
      var parent = s.parentId ? scroll.querySelector('[data-node="' + s.parentId + '"]') : orch;
      var live = s.streaming && sh.shownStatus(s) === "running" && !sh.waitingForNetwork(s);
      html += path(rect(parent), rect(node), live);
    });
    svg.innerHTML = html;
  }

  /* ------------------------------------------------------------------------
     Keyboard: the nodes and the dock are one Tab stop each; arrow keys move
     to the nearest node in that direction, across both groups.
     ------------------------------------------------------------------------ */
  function groups() {
    return Array.prototype.slice.call(sh.el.graph.querySelectorAll(".graph__nodes, .graph__dock"));
  }
  function itemsOf(group) { return Array.prototype.slice.call(group.querySelectorAll(":scope > button")); }
  function setStop(group, item) { itemsOf(group).forEach(function (n) { n.tabIndex = n === item ? 0 : -1; }); }

  function nearest(from, dir) {
    var a = from.getBoundingClientRect();
    var ax = a.left + a.width / 2;
    var ay = a.top + a.height / 2;
    var best = null;
    var bestScore = Infinity;
    groups().forEach(function (g) {
      itemsOf(g).forEach(function (n) {
        if (n === from) return;
        var b = n.getBoundingClientRect();
        var dx = b.left + b.width / 2 - ax;
        var dy = b.top + b.height / 2 - ay;
        var along = dx * dir[0] + dy * dir[1];
        var across = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]);
        if (along < 8 || across > along * 2) return;        /* only what lies in that direction */
        var score = along + across * 2;
        if (score < bestScore) { bestScore = score; best = n; }
      });
    });
    return best;
  }

  function onGraphKey(e) {
    var item = e.target.closest ? e.target.closest(".graph__nodes > button, .graph__dock > button") : null;
    if (!item || e.metaKey || e.ctrlKey) return;
    var dir = NAV_KEYS[e.key];
    if (dir && e.altKey) {
      if (!item.hasAttribute("data-node")) return;
      e.preventDefault();
      nudge(item.getAttribute("data-node"), dir[0], dir[1]);
      return;
    }
    if (e.altKey) return;
    var list = itemsOf(item.parentNode);
    var next = dir ? nearest(item, dir) : e.key === "Home" ? list[0] : e.key === "End" ? list[list.length - 1] : null;
    if (!dir && !next) return;
    e.preventDefault();
    if (next) next.focus();
  }

  screens.graph = function (graphEl, info) {
    var p = info.project;
    if (screens.routerRefresh) screens.routerRefresh();          /* the !command target line names the focused project */
    if (info.slim || !p || sh.st() === "loading") return false;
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
    groups().forEach(function (g) {
      var list = itemsOf(g);
      setStop(g, g.querySelector(":scope > .is-pane-focused") || g.querySelector(':scope > [aria-current="true"]') || list[0]);
    });
    return true;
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
      var item = e.target.closest ? e.target.closest(".graph__nodes > button, .graph__dock > button") : null;
      if (item) setStop(item.parentNode, item);
    });
    graph.addEventListener("pointerdown", onNodeDown);
    graph.addEventListener("pointermove", onNodeMove);
    graph.addEventListener("pointerup", onNodeUp);
    graph.addEventListener("pointercancel", onNodeUp);
    /* Capture phase: the click that ends a drag must not open a pane. */
    [graph, strip].forEach(function (n) {
      n.addEventListener("click", function (e) {
        if (!swallowClick) return;
        e.stopPropagation();
        e.preventDefault();
      }, true);
    });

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
      new ResizeObserver(function () { drawEdges(); }).observe(graph);
      new ResizeObserver(function () { screens.paneMap(); }).observe(strip);
    }
    doc.addEventListener("talos:settings-change", function () { setTimeout(function () { drawEdges(); screens.paneMap(); }, 0); });
  });
})(window);
