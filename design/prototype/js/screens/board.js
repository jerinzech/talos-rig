// SPDX-License-Identifier: Apache-2.0
/* ==========================================================================
   Talos screens: the Board pane (phase 3)
   --------------------------------------------------------------------------
   Four columns: Future Plans, Building, Review, Completed.
   One Tab stop for all cards; the focused card's own buttons follow it.

     Arrow keys        move focus between cards and columns
     Alt+Arrow         move the card (same as dragging it)
     Enter             open the card
     N                 new card
     Delete            delete the card

   Every edit is one undo step, is saved, and is optimistic: if the core
   rejects it (Simulate menu) the card goes back and a toast says so.
   Dispatch starts an agent, so it is not an undo step; a failed start puts
   the card back.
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
  var esc = ui.esc;
  var sh = Talos.shell;
  var screens = Talos.screens;
  var px = ui.cssPx;

  var COLS = ["future", "in_progress", "review", "done"];
  var TAGS = ["Future Plan", "Feature", "Infra", "Test", "Security"];
  var DRAG_START = 5;
  var view = {};      /* per project: { focus: cardId, closed: { col: true } } */
  var seq = 0;

  function rtl() { return doc.documentElement.dir === "rtl"; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function colName(col) { return t("app.board.col." + col); }
  function stateOf(pid) { return view[pid] || (view[pid] = { focus: null, closed: {} }); }
  function readOnly() { return !sh.coreOk(); }
  function taskById(id) { return mock.tasks.filter(function (k) { return k.id === id; })[0]; }
  function colTasks(pid, col) { return screens.tasksOf(pid).filter(function (k) { return k.column === col; }); }
  function bodies(pid) { return Array.prototype.slice.call(sh.el.strip.querySelectorAll('[data-board="' + pid + '"]')); }

  /* ------------------------------------------------------------------------
     Data changes
     ------------------------------------------------------------------------ */
  function persist() { sh.data.tasks = mock.tasks; sh.saveData(); }
  function restore(snapshot) {
    mock.tasks.length = 0;
    Array.prototype.push.apply(mock.tasks, clone(snapshot));
    persist();
    refresh();
  }
  /** Everything that shows card counts. Board bodies redraw in place so column scroll positions stay. */
  function refresh() {
    sh.keepFocus(function () {
      Array.prototype.slice.call(sh.el.strip.querySelectorAll("[data-board]")).forEach(function (body) { draw(body, mock.projectById[body.getAttribute("data-board")]); });
      screens.p1(sh.PANELS.p1.body);
      sh.renderGraph();
      sh.renderStatusbar();
    });
  }

  /** Apply one edit. fn changes mock.tasks. Returns false when the board is read-only. */
  function edit(label, fn, rejectKey) {
    if (readOnly()) { sh.say(t("app.board.readOnly")); return false; }
    var before = clone(mock.tasks);
    var rejected = sh.takeReject();
    fn();
    var after = clone(mock.tasks);
    persist();
    refresh();
    if (rejected) {
      setTimeout(function () {
        restore(before);
        ui.toast({ variant: "danger", title: t(rejectKey || "app.board.rejected"), description: t("app.board.rejectedDesc") });
      }, 600);
    } else {
      sh.record(label, function () { restore(before); }, function () { restore(after); });
    }
    return true;
  }

  /** Put a task at a position in a column. Order inside a column is the order in mock.tasks. */
  function place(task, col, index) {
    mock.tasks.splice(mock.tasks.indexOf(task), 1);
    task.column = col;
    var list = mock.tasks.filter(function (k) { return k.projectId === task.projectId && k.column === col; });
    if (index >= list.length) mock.tasks.push(task);
    else mock.tasks.splice(mock.tasks.indexOf(list[Math.max(0, index)]), 0, task);
  }

  function moveCard(id, col, index, body) {
    var task = taskById(id);
    if (!task) return;
    var list = colTasks(task.projectId, col).filter(function (k) { return k !== task; });
    index = Math.max(0, Math.min(list.length, index));
    var from = colTasks(task.projectId, task.column).indexOf(task);
    if (col === task.column && index === from) return;
    stateOf(task.projectId).focus = id;
    stateOf(task.projectId).closed[col] = false;
    var ok = edit(t("app.undo.cardMove", { title: task.title }), function () { place(task, col, index); }, "app.board.rejectedMove");
    if (!ok) return;
    sh.say(t("app.board.moved", { column: colName(col), n: index + 1, total: list.length + 1 }));
    focusCard(body, id);
  }

  function deleteCard(id, body) {
    var task = taskById(id);
    if (!task) return;
    if (readOnly()) { sh.say(t("app.board.readOnly")); return; }
    var s = task.agentId ? mock.sessionById[task.agentId] : null;
    var busy = s && (s.status === "running" || s.status === "waiting");
    function go() {
      var cards = cardsIn(body);
      var i = cards.map(function (c) { return c.getAttribute("data-card"); }).indexOf(id);
      var neighbour = cards[i + 1] || cards[i - 1];
      stateOf(task.projectId).focus = neighbour ? neighbour.getAttribute("data-card") : null;
      var ok = edit(t("app.undo.cardDelete", { title: task.title }), function () { mock.tasks.splice(mock.tasks.indexOf(task), 1); }, "app.board.rejectedDelete");
      if (!ok) return;
      focusCard(body, stateOf(task.projectId).focus);
      ui.toast({ title: t("app.board.deleted"), description: task.title, action: { label: t("action.undo"), onClick: sh.undo } });
    }
    if (!busy) { go(); return; }
    ui.confirm({ title: t("app.board.deleteTitle", { title: task.title }), body: t("app.board.deleteBusy", { name: s.name }), confirmLabel: t("app.board.deleteConfirm"), danger: true })
      .then(function (yes) { if (yes) go(); });
  }

  function dispatch(id) {
    var task = taskById(id);
    if (!task) return;
    var p = mock.projectById[task.projectId];
    if (p.id !== sh.focusedId()) sh.focusProject(p.id, true);
    var back = null;
    sh.openSpawnDialog({
      name: task.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").split("-").slice(0, 3).join("-").slice(0, 24),
      task: task.title + (task.description ? "\n\n" + task.description : ""),
      onStarted: function (s) {
        back = clone(mock.tasks);
        place(task, "in_progress", colTasks(p.id, "in_progress").length);
        task.agentId = s.id;
        persist();
        refresh();
        ui.announce(t("app.board.dispatched", { title: task.title, name: s.name, column: colName("in_progress") }));
      },
      onFailed: function () {
        if (!back) return;
        restore(back);
        sh.say(t("app.board.dispatchBack", { title: task.title, column: colName("future") }));
      }
    });
  }

  /* ------------------------------------------------------------------------
     Card dialog: new and edit
     ------------------------------------------------------------------------ */
  function openCard(id, body, pid) {
    var task = id ? taskById(id) : null;
    var ro = readOnly();
    pid = task ? task.projectId : pid;
    var agents = mock.sessions.filter(function (s) { return s.projectId === pid && s.kind === "harness"; });
    function option(value, label, on) { return '<option value="' + esc(value) + '"' + (on ? " selected" : "") + ">" + esc(label) + "</option>"; }
    var lock = ro ? " disabled" : "";
    var dlg = sh.dialogShell("card-dialog", t(task ? "app.board.editTitle" : "app.board.newTitle"),
      (ro ? '<p class="pane__notice">' + icon("plug", { size: "sm" }) + "<span>" + esc(t("app.board.readOnly")) + "</span></p>" : "") +
      '<div class="field field--wide"><label class="field__label" for="card-title">' + esc(t("app.board.field.title")) + ' <span class="field__required" aria-hidden="true">*</span></label>' +
      '<input class="input" id="card-title" required autocomplete="off" maxlength="120" aria-describedby="card-title-err" value="' + esc(task ? task.title : "") + '"' + lock + (ro ? "" : " autofocus") + ">" +
      '<span class="field__error" id="card-title-err" hidden>' + icon("alert", { size: "sm" }) + "<span>" + esc(t("app.board.field.titleError")) + "</span></span></div>" +
      '<div class="field field--wide"><label class="field__label" for="card-desc">' + esc(t("app.board.field.desc")) + '</label><textarea class="textarea" id="card-desc"' + lock + ">" + esc(task ? task.description || "" : "") + "</textarea></div>" +
      '<div class="field-row"><div class="field"><label class="field__label" for="card-tag">' + esc(t("app.board.field.tag")) + '</label><span class="select"><select class="select__native" id="card-tag" data-no-l10n' + lock + ">" +
      TAGS.map(function (g) { return option(g, g, task ? task.tag === g : g === "Future Plan"); }).join("") + "</select>" + icon("chevron-down", { size: "sm", cls: "select__chevron" }) + "</span></div>" +
      '<div class="field"><label class="field__label" for="card-col">' + esc(t("app.board.field.column")) + '</label><span class="select"><select class="select__native" id="card-col"' + lock + ">" +
      COLS.map(function (c) { return option(c, colName(c), task ? task.column === c : c === "future"); }).join("") + "</select>" + icon("chevron-down", { size: "sm", cls: "select__chevron" }) + "</span></div></div>" +
      '<div class="field field--wide"><label class="field__label" for="card-agent">' + esc(t("app.board.field.agent")) + '</label><span class="select"><select class="select__native" id="card-agent"' + lock + ">" +
      option("", t("app.board.field.noAgent"), !task || !task.agentId) + agents.map(function (s) { return option(s.id, s.name, task && task.agentId === s.id); }).join("") +
      "</select>" + icon("chevron-down", { size: "sm", cls: "select__chevron" }) + '</span><span class="field__hint">' + esc(t("app.board.field.agentHint")) + "</span></div>",
      (task && !ro ? '<button type="button" class="btn btn--danger-quiet dialog__lead" data-delete>' + esc(t("app.board.delete")) + "</button>" : "") +
      '<button type="button" class="btn" data-close' + (ro ? " autofocus" : "") + ">" + esc(t(ro ? "action.close" : "action.cancel")) + "</button>" +
      (ro ? "" : '<button type="submit" class="btn btn--primary" value="confirm">' + esc(t(task ? "action.save" : "app.board.add")) + "</button>"));
    var title = dlg.querySelector("#card-title");
    var err = dlg.querySelector("#card-title-err");
    function setError(on) {
      err.hidden = !on;
      if (on) title.setAttribute("aria-invalid", "true"); else title.removeAttribute("aria-invalid");
    }
    title.addEventListener("input", function () { if (title.value.trim()) setError(false); });
    /* Not a submit button: Enter in a field must save, never delete. */
    var del = dlg.querySelector("[data-delete]");
    if (del) del.addEventListener("click", function () { dlg.close("delete"); });
    dlg.querySelector("form").addEventListener("submit", function (e) {
      if (e.submitter && e.submitter.value === "confirm" && !title.value.trim()) { e.preventDefault(); setError(true); title.focus(); }
    });
    ui.openDialog(dlg, {
      removeOnClose: true,
      onClose: function (value) {
        if (value === "delete") { deleteCard(id, body); return; }
        if (value !== "confirm") return;
        var next = { title: title.value.trim(), description: dlg.querySelector("#card-desc").value.trim(), tag: dlg.querySelector("#card-tag").value, column: dlg.querySelector("#card-col").value, agentId: dlg.querySelector("#card-agent").value || null };
        if (!task) {
          var card = { id: "k" + Date.now().toString(36) + ++seq, projectId: pid, column: next.column, tag: next.tag, title: next.title, description: next.description, agentId: next.agentId };
          stateOf(pid).focus = card.id;
          stateOf(pid).closed[card.column] = false;
          if (edit(t("app.undo.cardAdd", { title: card.title }), function () { place0(card); }, "app.board.rejectedAdd")) {
            focusCard(body, card.id);
            ui.announce(t("app.board.added", { title: card.title, column: colName(card.column) }));
          }
          return;
        }
        var same = Object.keys(next).every(function (k) { return (task[k] || null) === (next[k] || null); });
        if (same) return;
        stateOf(pid).focus = task.id;
        if (edit(t("app.undo.cardEdit", { title: next.title }), function () {
          var moved = next.column !== task.column;
          task.title = next.title; task.description = next.description; task.tag = next.tag; task.agentId = next.agentId;
          if (moved) place(task, next.column, colTasks(pid, next.column).length);
        })) {
          focusCard(body, task.id);
          sh.say(t("app.board.saved", { title: next.title }));
        }
      }
    });
  }
  /** A new card goes to the top of its column. */
  function place0(card) {
    mock.tasks.push(card);
    place(card, card.column, 0);
  }
  /** Used by the router's /plan command. */
  screens.addCard = function (pid, title) {
    var card = { id: "k" + Date.now().toString(36) + ++seq, projectId: pid, column: "future", tag: "Future Plan", title: title, description: "", agentId: null };
    stateOf(pid).focus = card.id;
    return edit(t("app.undo.cardAdd", { title: title }), function () { place0(card); }, "app.board.rejectedAdd");
  };

  /* ------------------------------------------------------------------------
     Render
     ------------------------------------------------------------------------ */
  function agentChip(task) {
    var s = task.agentId ? mock.sessionById[task.agentId] : null;
    if (!s) return "";
    var kind = sh.shownStatus(s);
    var text = kind === "starting" ? t("app.board.connecting") : s.name;
    return '<button type="button" class="kcard__agent" tabindex="-1" data-open-agent="' + s.id + '" data-fk="card:' + task.id + ':agent" aria-label="' + esc(t("app.board.openAgent", { name: s.name, status: t("status." + kind) })) + '">' +
      glyph(kind) + '<span class="truncate"' + (kind === "starting" ? "" : " data-no-l10n") + ">" + esc(text) + "</span></button>";
  }

  function cardHtml(task, i, total) {
    var ro = readOnly();
    return '<li class="kcol__item"><article class="kcard" tabindex="-1" data-card="' + task.id + '" data-fk="card:' + task.id + '" data-primary aria-labelledby="kc-' + task.id + '" aria-describedby="kd-' + task.id + '">' +
      '<span class="kcard__top"><span class="badge" data-no-l10n>' + esc(task.tag) + "</span>" +
      '<button type="button" class="btn btn--ghost btn--icon btn--sm kcard__more" tabindex="-1" data-card-more data-fk="card:' + task.id + ':more" aria-label="' + esc(t("app.board.more", { title: task.title })) + '">' + icon("more", { size: "sm" }) + "</button></span>" +
      '<h4 class="kcard__title" id="kc-' + task.id + '" data-no-l10n>' + esc(task.title) + "</h4>" +
      (task.description ? '<p class="kcard__desc" data-no-l10n>' + esc(task.description) + "</p>" : "") +
      '<span class="sr-only" id="kd-' + task.id + '">' + esc(t("app.board.cardPos", { column: colName(task.column), n: i + 1, total: total })) + "</span>" +
      (task.agentId && mock.sessionById[task.agentId] || task.column === "future"
        ? '<span class="kcard__foot">' + agentChip(task) + '<span class="grow"></span>' +
          (task.column === "future" ? '<button type="button" class="btn btn--sm" tabindex="-1" data-dispatch data-fk="card:' + task.id + ':go"' + (ro ? ' aria-disabled="true"' : "") + ">" + esc(t("app.board.dispatch")) + "</button>" : "") + "</span>"
        : "") + "</article></li>";
  }

  function skeleton() {
    return '<div class="board__cols" role="status" aria-label="' + esc(t("app.loading.board")) + '">' + COLS.map(function (c, i) {
      var n = [3, 2, 1, 2][i];
      var cards = "";
      while (n--) cards += '<span class="skeleton kcard--skeleton"></span>';
      return '<div class="kcol"><div class="kcol__head"><span class="skeleton" style="--w:48%"></span></div><div class="kcol__list">' + cards + "</div></div>";
    }).join("") + "</div>";
  }

  function draw(body, p) {
    if (!p) return;
    var s = stateOf(p.id);
    var scroll = {};
    body.querySelectorAll(".kcol__list").forEach(function (l) { scroll[l.getAttribute("data-list")] = l.scrollTop; });
    var narrow = body.classList.contains("is-narrow");

    var all = screens.tasksOf(p.id);
    var ro = readOnly();
    var html = '<div class="board" role="group" aria-label="' + esc(t("app.pane.boardTitle", { project: p.name })) + '" aria-describedby="board-keys-' + p.id + '">' +
      '<span class="sr-only" id="board-keys-' + p.id + '">' + esc(t("app.board.keys")) + "</span>" +
      (ro ? '<p class="pane__notice">' + icon("plug", { size: "sm" }) + "<span>" + esc(t("app.board.readOnly")) + "</span></p>" : "") +
      '<div class="board__bar"><span class="board__sum">' + esc(t("app.board.sum", { count: all.length })) + '</span><span class="grow"></span>' +
      '<button type="button" class="btn btn--sm" data-new-card data-fk="board:' + p.id + ':new"' + (ro ? ' aria-disabled="true"' : "") + ' data-tooltip="' + esc(t("app.board.new")) + '" data-tooltip-kbd="N">' + icon("plus", { size: "sm" }) + '<span class="btn__label">' + esc(t("app.board.new")) + "</span></button></div>";

    if (!all.length) {
      html += '<div class="board__empty">' + sh.emptyHtml({
        icon: "board", title: t("app.board.empty.title"), desc: t("app.board.empty.desc"),
        actions: '<button type="button" class="btn btn--sm btn--primary" data-new-card data-fk="board:' + p.id + ':new2"' + (ro ? ' aria-disabled="true"' : "") + ">" + esc(t("app.board.new")) + "</button>"
      }) + "</div>";
    } else {
      html += '<div class="board__cols">' + COLS.map(function (col) {
        var list = all.filter(function (k) { return k.column === col; });
        var open = !narrow || !s.closed[col];
        var hid = "kh-" + p.id + "-" + col;
        return '<section class="kcol kcol--' + col + '" data-col="' + col + '" aria-labelledby="' + hid + '">' +
          '<h3 class="kcol__head" id="' + hid + '">' +
          (narrow
            ? '<button type="button" class="kcol__toggle" data-col-toggle aria-expanded="' + (open ? "true" : "false") + '" data-fk="col:' + p.id + ":" + col + '">' + icon("chevron-right", { size: "sm" }) + "<span>" + esc(colName(col)) + '</span><span class="badge badge--count" data-no-l10n>' + list.length + "</span></button>"
            : "<span>" + esc(colName(col)) + '</span><span class="badge badge--count" data-no-l10n>' + list.length + "</span>") + "</h3>" +
          '<ul class="kcol__list" data-list="' + col + '"' + (open ? "" : " hidden") + ">" +
          (list.length ? list.map(function (k, i) { return cardHtml(k, i, list.length); }).join("") : '<li class="kcol__hint">' + esc(t(ro ? "app.board.colEmptyRo" : "app.board.colEmpty")) + "</li>") +
          "</ul></section>";
      }).join("") + "</div>";
    }
    body.innerHTML = html + "</div>";
    body.querySelectorAll(".kcol__list").forEach(function (l) { l.scrollTop = scroll[l.getAttribute("data-list")] || 0; });
    body.querySelectorAll("[data-card-more]").forEach(function (b) {
      ui.menuButton(b, function () { return cardMenu(b.closest(".kcard").getAttribute("data-card"), body); }, { placement: "bottom-end" });
    });
    var stop = (s.focus && body.querySelector('[data-card="' + s.focus + '"]')) || body.querySelector(".kcard");
    setStop(body, stop);
  }

  function cardsIn(body) { return Array.prototype.slice.call(body.querySelectorAll(".kcard")).filter(function (c) { return !c.closest("[hidden]"); }); }
  function setStop(body, card) {
    body.querySelectorAll(".kcard").forEach(function (c) {
      var on = c === card;
      c.tabIndex = on ? 0 : -1;
      c.querySelectorAll("button").forEach(function (b) { b.tabIndex = on ? 0 : -1; });
    });
  }
  function focusCard(body, id) {
    var live = body && body.isConnected ? body : null;
    var card = live && id ? live.querySelector('[data-card="' + id + '"]') : null;
    if (!card && id) card = sh.el.strip.querySelector('[data-card="' + id + '"]');
    if (card) { card.focus(); card.scrollIntoView({ block: "nearest", inline: "nearest" }); }
    else if (live) { var btn = live.querySelector("[data-new-card]"); if (btn) btn.focus(); }
  }

  function cardMenu(id, body) {
    var task = taskById(id);
    if (!task) return [];
    var ro = readOnly();
    var s = task.agentId ? mock.sessionById[task.agentId] : null;
    var items = [
      { label: t(ro ? "app.board.view" : "app.board.edit"), shortcut: "key:open", onSelect: function () { openCard(id, body); } },
      { label: t("app.board.moveTo"), disabled: ro, submenu: COLS.map(function (c) {
        return { type: "radio", label: colName(c), checked: c === task.column, onSelect: function () { if (c !== task.column) moveCard(id, c, colTasks(task.projectId, c).length, body); } };
      }) }
    ];
    if (task.column === "future") items.push({ label: t("app.board.dispatch") + "\u2026", disabled: ro, onSelect: function () { dispatch(id); } });
    if (s) items.push({ label: t("cmd.open-pane"), onSelect: function () { sh.openPane(s.id); } });
    items.push(sh.SEP, { label: t("app.board.delete"), danger: true, disabled: ro, shortcut: "Del", onSelect: function () { deleteCard(id, body); } });
    return items;
  }

  /* ------------------------------------------------------------------------
     Keyboard
     ------------------------------------------------------------------------ */
  function onKey(e, body, p) {
    if (e.metaKey || e.ctrlKey) return;
    var typing = e.target.matches("input, textarea, select");
    if (!typing && !e.altKey && e.key.toLowerCase() === "n") {
      e.preventDefault();
      if (readOnly()) sh.say(t("app.board.readOnly")); else openCard(null, body, p.id);
      return;
    }
    var card = e.target.closest(".kcard");
    if (!card || e.target !== card) return;
    var id = card.getAttribute("data-card");
    var task = taskById(id);
    var col = task.column;
    var ci = COLS.indexOf(col);
    var narrow = body.classList.contains("is-narrow");
    var inCol = Array.prototype.slice.call(card.closest(".kcol__list").querySelectorAll(".kcard"));
    var i = inCol.indexOf(card);
    var horiz = e.key === "ArrowLeft" ? (rtl() ? 1 : -1) : e.key === "ArrowRight" ? (rtl() ? -1 : 1) : 0;
    var vert = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;

    if (e.altKey && (horiz || vert)) {
      e.preventDefault();
      if (vert) {
        if (inCol[i + vert]) moveCard(id, col, i + vert, body);
        else sh.say(t("app.board.atEnd"));
      } else if (COLS[ci + horiz]) {
        moveCard(id, COLS[ci + horiz], i, body);
      } else sh.say(t("app.board.atEnd"));
      return;
    }
    if (e.altKey) return;

    var next = null;
    if (vert) {
      next = inCol[i + vert];
      if (!next && narrow) {                                  /* stacked columns read as one list */
        var flat = cardsIn(body);
        next = flat[flat.indexOf(card) + vert];
      }
    } else if (horiz) {
      for (var c = ci + horiz; c >= 0 && c < COLS.length && !next; c += horiz) {
        var list = body.querySelector('[data-list="' + COLS[c] + '"]');
        var cards = list && !list.hidden ? list.querySelectorAll(".kcard") : [];
        next = cards[Math.min(i, cards.length - 1)] || null;
      }
    } else if (e.key === "Home") next = inCol[0];
    else if (e.key === "End") next = inCol[inCol.length - 1];
    else if (e.key === "Enter") { e.preventDefault(); openCard(id, body); return; }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); deleteCard(id, body); return; }
    else return;
    e.preventDefault();
    if (next) { next.focus(); next.scrollIntoView({ block: "nearest", inline: "nearest" }); }
  }

  /* ------------------------------------------------------------------------
     Pointer: drag a card to another place
     ------------------------------------------------------------------------ */
  var drag = null;
  var swallow = false;

  function dropTarget(body, x, y) {
    var cols = Array.prototype.slice.call(body.querySelectorAll(".kcol"));
    var hit = cols.filter(function (c) { var r = c.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; })[0];
    if (!hit) return null;
    var list = hit.querySelector(".kcol__list");
    if (list.hidden) return { col: hit.getAttribute("data-col"), index: Infinity, list: list, before: null };
    var cards = Array.prototype.slice.call(list.querySelectorAll(".kcard")).filter(function (c) { return c !== drag.card; });
    var index = 0;
    cards.forEach(function (c) { var r = c.getBoundingClientRect(); if (y > r.top + r.height / 2) index++; });
    return { col: hit.getAttribute("data-col"), index: index, list: list, before: cards[index] || null };
  }
  function clearDrop(body) {
    body.querySelectorAll(".kdrop").forEach(function (n) { n.remove(); });
    body.querySelectorAll(".kcol.is-drop").forEach(function (n) { n.classList.remove("is-drop"); });
  }
  function endDrag(body, commit, e) {
    var d = drag;
    drag = null;
    if (!d) return;
    doc.removeEventListener("keydown", d.onKey, true);
    clearDrop(body);
    d.card.classList.remove("is-dragging");
    if (!d.moved) return;
    swallow = true;
    setTimeout(function () { swallow = false; }, 0);
    var hit = commit ? d.hit : null;
    if (hit) moveCard(d.id, hit.col, hit.index, body);
  }

  function bind(body, p) {
    body.setAttribute("data-roving", "");                        /* cards share one Tab stop */
    body.addEventListener("keydown", function (e) { onKey(e, body, p); });
    body.addEventListener("focusin", function (e) {
      var card = e.target.closest(".kcard");
      if (card) { setStop(body, card); stateOf(p.id).focus = card.getAttribute("data-card"); }
    });
    body.addEventListener("click", function (e) {
      if (swallow) { e.stopPropagation(); e.preventDefault(); return; }
      var card = e.target.closest(".kcard");
      var id = card ? card.getAttribute("data-card") : null;
      var hit;
      if (e.target.closest("[aria-disabled='true']")) { sh.say(t("app.board.readOnly")); e.stopPropagation(); return; }
      if (e.target.closest("[data-new-card]")) openCard(null, body, p.id);
      else if ((hit = e.target.closest("[data-col-toggle]"))) {
        var col = hit.closest(".kcol").getAttribute("data-col");
        stateOf(p.id).closed[col] = hit.getAttribute("aria-expanded") === "true";
        sh.keepFocus(function () { draw(body, p); });
      }
      else if ((hit = e.target.closest("[data-open-agent]"))) sh.openPane(hit.getAttribute("data-open-agent"));
      else if (e.target.closest("[data-dispatch]")) dispatch(id);
      else if (card && !e.target.closest("button")) card.focus();
    }, true);
    body.addEventListener("dblclick", function (e) {
      var card = e.target.closest(".kcard");
      if (card && !e.target.closest("button")) openCard(card.getAttribute("data-card"), body);
    });
    ui.contextMenu(body, function (e) {
      var card = e.target.closest ? e.target.closest(".kcard") : null;
      return card ? cardMenu(card.getAttribute("data-card"), body) : null;
    });

    body.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 || !e.isPrimary || readOnly()) return;
      var card = e.target.closest(".kcard");
      if (!card || e.target.closest("button")) return;
      drag = { card: card, id: card.getAttribute("data-card"), pointer: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false, hit: null };
    });
    body.addEventListener("pointermove", function (e) {
      var d = drag;
      if (!d || e.pointerId !== d.pointer) return;
      if (!d.moved) {
        if (Math.abs(e.clientX - d.x0) < DRAG_START && Math.abs(e.clientY - d.y0) < DRAG_START) return;
        d.moved = true;
        d.card.classList.add("is-dragging");
        try { d.card.setPointerCapture(d.pointer); } catch (err) { /* pointer already gone */ }
        d.onKey = function (k) {
          if (k.key !== "Escape") return;
          k.preventDefault();
          k.stopPropagation();
          endDrag(body, false);
          sh.say(t("app.msg.dragCancelled"));
        };
        doc.addEventListener("keydown", d.onKey, true);
      }
      clearDrop(body);
      var hit = (d.hit = dropTarget(body, e.clientX, e.clientY));
      if (!hit) return;
      hit.list.closest(".kcol").classList.add("is-drop");
      if (hit.list.hidden) return;
      var line = doc.createElement("li");
      line.className = "kdrop";
      line.setAttribute("aria-hidden", "true");
      hit.list.insertBefore(line, hit.before ? hit.before.closest(".kcol__item") : null);
      var r = hit.list.getBoundingClientRect();
      if (e.clientY > r.bottom - 32) hit.list.scrollTop += 16;
      else if (e.clientY < r.top + 32) hit.list.scrollTop -= 16;
    });
    body.addEventListener("pointerup", function (e) { if (drag && e.pointerId === drag.pointer) endDrag(body, true, e); });
    body.addEventListener("pointercancel", function () { endDrag(body, false); });

    /* Narrow panes stack the columns as collapsible sections. */
    if ("ResizeObserver" in global) {
      new ResizeObserver(function (entries) {
        var narrow = entries[0].contentRect.width < px("--board-narrow-w");
        if (narrow === body.classList.contains("is-narrow")) return;
        body.classList.toggle("is-narrow", narrow);
        sh.keepFocus(function () { draw(body, p); });
      }).observe(body);
    }
  }

  /* The board is a heavy view, so it loads when its pane first opens: skeleton
     cards first, then the columns. Later renders are immediate. */
  var LOAD_MS = 450;
  var loaded = {};
  var wanted = {};     /* column to focus once a board has loaded */

  screens.board = function (body, p) {
    /* The pane is not in the document yet, so take the width the layout will give it. */
    var w = sh.layout.paneWidths["board:" + p.id] || sh.paneBase("board");
    body.classList.toggle("is-narrow", w < px("--board-narrow-w"));
    bind(body, p);
    if (loaded[p.id]) { draw(body, p); return; }
    body.innerHTML = '<div class="board">' + skeleton() + "</div>";
    setTimeout(function () {
      loaded[p.id] = true;
      if (!body.isConnected) return;
      var pane = body.closest(".pane");
      var here = pane.contains(doc.activeElement);            /* the person has not moved on */
      draw(body, p);
      if (wanted[p.id]) screens.focusColumn(p.id, wanted[p.id]);
      else if (here && !body.contains(doc.activeElement)) { var stop = body.querySelector('.kcard[tabindex="0"]'); if (stop) stop.focus(); }
      delete wanted[p.id];
    }, LOAD_MS);
  };

  /** Focus the first card of a column (used by the scope card's Completed count). */
  screens.focusColumn = function (pid, col) {
    var body = bodies(pid)[0];
    if (!body) return;
    if (!loaded[pid]) { wanted[pid] = col; return; }
    var s = stateOf(pid);
    if (s.closed[col]) { s.closed[col] = false; draw(body, mock.projectById[pid]); }
    var card = body.querySelector('[data-list="' + col + '"] .kcard');
    if (card) { card.focus(); card.scrollIntoView({ block: "nearest", inline: "nearest" }); }
  };
  screens.refreshBoards = refresh;
})(window);
