// SPDX-License-Identifier: Apache-2.0
/* ==========================================================================
   Talos screens: router prompt (phase 3)
   --------------------------------------------------------------------------
     plain text        message to the focused project's orchestrator
     @name [text]      another project's orchestrator (alone: focus it)
     /command          /plan /kanban /ghostty /spawn /approve-all
     !command          shell command in a new terminal of the focused project

   A combobox: suggestions for @ and / open above the field. The line above
   the field names where a !command will run before Enter is pressed.
   History is kept in memory only; nothing typed here is logged or stored,
   except messages queued while offline (the shell keeps those).
   ========================================================================== */
(function (global) {
  "use strict";

  var Talos = global.Talos;
  var doc = document;
  var ui = Talos.ui;
  var t = Talos.t;
  var icon = Talos.icon;
  var esc = ui.esc;
  var sh = Talos.shell;
  var screens = Talos.screens;

  var COMMANDS = ["plan", "kanban", "ghostty", "spawn", "approve-all"];
  var MAX_OPTIONS = 8;
  var MAX_HISTORY = 50;

  var input, popup, note;
  var options = [];        /* [{ value, label, desc, icon }] */
  var active = -1;
  var history = [];
  var at = -1;             /* position in history while recalling; -1 = the draft */
  var draft = "";
  var returnTo = null;

  function projectByName(name) {
    var n = name.toLowerCase();
    return sh.projects().filter(function (p) { return p.name.toLowerCase() === n; })[0];
  }

  /* --- Note line ---------------------------------------------------------- */
  function setNote(text, variant) {
    note.hidden = !text;
    note.className = "router__note" + (variant ? " router__note--" + variant : "");
    note.innerHTML = text ? icon(variant === "danger" ? "alert" : variant === "warning" ? "lock" : "terminal", { size: "sm" }) + "<span>" + esc(text) + "</span>" : "";
  }
  /** A problem with what was typed: shown above the field and announced. The text stays. */
  function refuse(text, variant) {
    setNote(text, variant || "danger");
    input.setAttribute("aria-invalid", "true");
  }
  function targetNote() {
    var value = input.value;
    input.removeAttribute("aria-invalid");
    if (value.charAt(0) !== "!") { setNote(""); return; }
    var p = sh.focusedProject();
    if (!p) setNote(t("app.router.noProject"), "warning");
    else if (sh.folderDenied(p.id)) setNote(t("app.router.denied"), "warning");
    else setNote(t("app.router.target", { project: p.name, path: p.cwd }));
  }

  /* --- Suggestions -------------------------------------------------------- */
  function suggest() {
    var value = input.value;
    var m = /^([@\/])(\S*)$/.exec(value);
    options = [];
    if (m && m[1] === "@") {
      var q = m[2].toLowerCase();
      var list = sh.projects().filter(function (p) { return p.name.toLowerCase().indexOf(q) >= 0; });
      list.sort(function (a, b) { return (a.name.toLowerCase().indexOf(q) === 0 ? 0 : 1) - (b.name.toLowerCase().indexOf(q) === 0 ? 0 : 1); });
      options = list.slice(0, MAX_OPTIONS).map(function (p) {
        return { value: "@" + p.name + " ", label: "@" + p.name, desc: t(p.id === sh.focusedId() ? "app.router.opt.focused" : "app.router.opt.project"), icon: "project", data: true };
      });
    } else if (m) {
      options = COMMANDS.filter(function (c) { return c.indexOf(m[2].toLowerCase()) === 0; }).map(function (c) {
        return { value: "/" + c + " ", label: "/" + c, desc: t("app.router.cmd." + c), icon: "enter" };
      });
    }
    active = options.length ? 0 : -1;
    drawPopup();
  }
  function drawPopup() {
    var open = options.length > 0;
    popup.hidden = !open;
    input.setAttribute("aria-expanded", open ? "true" : "false");
    if (!open) { popup.innerHTML = ""; input.removeAttribute("aria-activedescendant"); return; }
    popup.innerHTML = options.map(function (o, i) {
      return '<div class="router__option" role="option" id="router-opt-' + i + '" data-index="' + i + '" aria-selected="' + (i === active ? "true" : "false") + '">' +
        icon(o.icon, { size: "sm" }) + '<span class="router__optname" data-no-l10n>' + esc(o.label) + '</span><span class="router__optdesc">' + esc(o.desc) + "</span></div>";
    }).join("");
    input.setAttribute("aria-activedescendant", "router-opt-" + active);
    var node = popup.children[active];
    if (node) node.scrollIntoView({ block: "nearest" });
  }
  function closePopup() { options = []; active = -1; drawPopup(); }
  function accept(i) {
    var o = options[i];
    if (!o) return;
    input.value = o.value;
    closePopup();
    targetNote();
    input.focus();
  }

  /* --- Sending ------------------------------------------------------------ */
  function done(message) {
    var text = input.value.trim();
    if (text && history[history.length - 1] !== text) history.push(text);
    if (history.length > MAX_HISTORY) history.shift();
    at = -1;
    draft = "";
    input.value = "";
    input.removeAttribute("aria-invalid");
    setNote("");
    if (message) sh.say(message);
  }

  function send(p, text) {
    if (sh.st() === "offline") {
      var all = input.value.trim();
      done();
      sh.queueRouter(p.id, all);                       /* announces the queue length */
      return;
    }
    sh.emit(p.id, null, "router: message delivered to the orchestrator");
    done(t("app.router.sent", { project: p.name }));
  }

  function runCommand(name, args) {
    var p = sh.focusedProject();
    if (COMMANDS.indexOf(name) < 0) {
      refuse(t("app.router.unknown", { name: name, list: COMMANDS.map(function (c) { return "/" + c; }).join(", ") }));
      return;
    }
    if (name === "plan") {
      if (!args) { refuse(t("app.router.planEmpty")); return; }
      if (screens.addCard(p.id, args)) done(t("app.router.planned", { project: p.name }));
      return;
    }
    if (name === "approve-all" && !sh.pendingApprovals().length) { refuse(t("app.msg.noApprovals"), "warning"); return; }
    done();
    if (name === "kanban") sh.run("board");
    else if (name === "ghostty") sh.run("new-terminal");
    else if (name === "spawn") sh.openSpawnDialog({ name: args });
    else sh.run("approve-all");
  }

  screens.routerSubmit = function () {
    var text = input.value.trim();
    closePopup();
    if (!text) return;
    var state = sh.st();
    if (!sh.hasProjects()) { refuse(t(state === "loading" ? "app.router.waiting" : "app.router.noProject"), "warning"); return; }
    if (state === "error") { refuse(t("app.msg.unavailable"), "warning"); return; }

    var p = sh.focusedProject();
    var first = text.charAt(0);
    if (first === "!") {
      var command = text.slice(1).trim();
      if (!command) { refuse(t("app.router.shellEmpty")); return; }
      if (sh.folderDenied(p.id)) { refuse(t("app.router.denied"), "warning"); return; }
      done(t("app.router.ran", { project: p.name }));
      sh.newTerminal(command);
      return;
    }
    if (first === "/") {
      var cm = /^\/(\S*)\s*([\s\S]*)$/.exec(text);
      runCommand(cm[1].toLowerCase(), cm[2].trim());
      return;
    }
    if (first === "@") {
      var m = /^@(\S*)\s*([\s\S]*)$/.exec(text);
      var target = projectByName(m[1]);
      if (!target) { refuse(t("app.router.noSuch", { name: m[1] })); return; }
      if (!m[2].trim()) { done(); sh.focusProject(target.id); return; }
      send(target, m[2].trim());
      return;
    }
    send(p, text);
  };

  /* --- Keys --------------------------------------------------------------- */
  function recall(delta) {
    if (!history.length) return;
    if (at < 0) { if (delta > 0) return; draft = input.value; at = history.length; }
    at += delta;
    if (at >= history.length) { at = -1; input.value = draft; }
    else { at = Math.max(0, at); input.value = history[at]; }
    targetNote();
    var end = input.value.length;
    input.setSelectionRange(end, end);
  }

  function onKey(e) {
    var open = options.length > 0;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      var d = e.key === "ArrowDown" ? 1 : -1;
      if (open) { active = (active + d + options.length) % options.length; drawPopup(); }
      else recall(d);
    } else if (open && (e.key === "Enter" || e.key === "Tab") && !e.shiftKey) {
      e.preventDefault();
      accept(active);
    } else if (e.key === "Escape") {
      e.preventDefault();
      if (open) closePopup();
      else if (input.value) { input.value = ""; at = -1; targetNote(); }
      else if (!note.hidden) setNote("");
      else {
        var back = returnTo && returnTo.isConnected && returnTo.offsetParent !== null ? returnTo : sh.el.stage;
        back.focus();
      }
    }
  }

  screens.inits.push(function () {
    input = sh.el.routerInput;
    popup = doc.getElementById("router-popup");
    note = doc.getElementById("router-note");
    input.addEventListener("input", function () { at = -1; suggest(); targetNote(); });
    input.addEventListener("keydown", onKey);
    input.addEventListener("focus", function (e) {
      if (e.relatedTarget && !sh.el.router.contains(e.relatedTarget)) returnTo = e.relatedTarget;
    });
    input.addEventListener("blur", function () { setTimeout(function () { if (doc.activeElement !== input) closePopup(); }, 0); });
    popup.addEventListener("mousedown", function (e) { e.preventDefault(); });     /* keep focus in the field */
    popup.addEventListener("click", function (e) {
      var o = e.target.closest(".router__option");
      if (o) accept(+o.getAttribute("data-index"));
    });
    /* The target line names the focused project, so it follows project and state changes. */
    doc.addEventListener("talos:settings-change", function () { if (!popup.hidden) drawPopup(); if (input.value) targetNote(); });
  });
  screens.routerRefresh = function () { if (input && input.value.charAt(0) === "!") targetNote(); };
})(window);
