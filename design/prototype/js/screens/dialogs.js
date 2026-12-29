// SPDX-License-Identifier: Apache-2.0
/* ==========================================================================
   Talos screens: Settings, Add Project, permission help, release notes
   (phase 3)
   --------------------------------------------------------------------------
   Settings apply at once; there is no Save. The OS pieces (folder picker,
   notification permission, log folder) are simulated and say so.
   ========================================================================== */
(function (global) {
  "use strict";

  var Talos = global.Talos;
  var doc = document;
  var ui = Talos.ui;
  var t = Talos.t;
  var mock = Talos.mock;
  var icon = Talos.icon;
  var esc = ui.esc;
  var sh = Talos.shell;
  var screens = Talos.screens;
  var settings = Talos.settings;

  var VERSION = "0.3.0-prototype";
  function platform() { return settings.get("platform"); }
  function pref(key, fallback) { var v = sh.data.prefs[key]; return v === undefined ? fallback : v; }
  function setPref(key, value) { sh.data.prefs[key] = value; sh.saveData(); }
  function closeButton(focus) { return '<button type="button" class="btn" data-close' + (focus ? " autofocus" : "") + ">" + esc(t("action.close")) + "</button>"; }

  /* ------------------------------------------------------------------------
     Settings
     ------------------------------------------------------------------------ */
  var APPEARANCE = [
    ["theme", ["light", "dark", "high-contrast"]],
    ["density", ["comfortable", "compact"]],
    ["scale", ["100", "125", "150"]],
    ["motion", ["full", "reduced"]]
  ];
  var NOTIFY = ["approval", "finished", "exited", "network"];
  var TABS = ["appearance", "keyboard", "notifications", "privacy", "updates"];
  var lastTab = "appearance";

  function segmentedRow(key, values) {
    var current = settings.get(key);
    return '<div class="setting"><span class="setting__label" id="set-' + key + '-label">' + esc(t("app.settings." + key)) + "</span>" +
      '<div class="segmented" role="radiogroup" aria-labelledby="set-' + key + '-label" data-ui="segmented" data-setting="' + key + '">' +
      values.map(function (v) {
        return '<button type="button" class="segmented__option" role="radio" aria-checked="' + (v === current ? "true" : "false") + '" data-value="' + v + '">' + esc(t("app.settings." + key + "." + v)) + "</button>";
      }).join("") + "</div></div>";
  }
  function switchRow(id, labelKey, on, hintKey) {
    return '<div class="setting"><label class="switch"><input class="switch__input" type="checkbox" role="switch" id="' + id + '"' + (on ? " checked" : "") + (hintKey ? ' aria-describedby="' + id + '-hint"' : "") + '><span class="switch__label">' + esc(t(labelKey)) + "</span></label>" +
      (hintKey ? '<span class="field__hint" id="' + id + '-hint">' + esc(t(hintKey)) + "</span>" : "") + "</div>";
  }

  function notifyHtml() {
    var perm = pref("notifyPermission", "unasked");     /* unasked | granted | denied */
    var html = "<p>" + esc(t("app.settings.notify.intro")) + "</p>";
    if (perm === "denied") {
      html += '<div class="banner banner--warning" role="status">' + icon("bell") + '<span class="banner__text"><span class="banner__title">' + esc(t("app.settings.notify.deniedTitle")) + "</span> " +
        esc(t("app.settings.notify.denied." + platform())) + '</span><span class="banner__actions"><button type="button" class="btn btn--sm" data-notify="open">' + esc(t("app.settings.notify.openSettings." + platform())) + "</button></span></div>";
    }
    html += NOTIFY.map(function (k) {
      return switchRow("notify-" + k, "app.settings.notify." + k, perm === "granted" && pref("notify." + k, k === "approval"), null);
    }).join("");
    return html;
  }

  function settingsBody() {
    var auto = pref("autoUpdate", true);
    var panels = {
      appearance: APPEARANCE.map(function (row) { return segmentedRow(row[0], row[1]); }).join("") + '<p class="field__hint">' + esc(t("app.settings.appearanceHint")) + "</p>",
      keyboard: sh.shortcutsHtml(),
      notifications: '<div id="notify-body" class="settings__group">' + notifyHtml() + "</div>",
      privacy: "<p>" + esc(t("app.settings.privacy.lead")) + '</p><dl class="deflist"><dt>' + esc(t("app.settings.privacy.logged")) + "</dt><dd>" + esc(t("app.settings.privacy.loggedList")) + "</dd><dt>" +
        esc(t("app.settings.privacy.never")) + "</dt><dd>" + esc(t("app.settings.privacy.neverList")) + "</dd><dt>" + esc(t("app.settings.privacy.where")) + "</dt><dd>" + esc(t("app.settings.privacy.whereText")) + "</dd></dl>" +
        '<button type="button" class="btn" data-reveal-logs>' + esc(t("app.settings.privacy.reveal." + platform())) + "</button>",
      updates: switchRow("set-auto-update", "app.settings.updates.auto", auto, "app.settings.updates.autoHint") +
        '<div class="setting"><span class="setting__label">' + esc(t("app.settings.updates.version")) + '</span><span class="mono" data-no-l10n>' + esc(VERSION) + "</span></div>" +
        '<button type="button" class="btn" data-check-updates>' + esc(t("cmd.updates")) + "</button>"
    };
    return '<div class="tabs" role="tablist" aria-label="' + esc(t("app.settings.title")) + '">' + TABS.map(function (k) {
      return '<button type="button" class="tab" role="tab" id="set-tab-' + k + '" data-value="' + k + '" aria-selected="' + (k === lastTab ? "true" : "false") + '" aria-controls="set-panel-' + k + '">' + esc(t("app.settings." + k)) + "</button>";
    }).join("") + "</div>" + TABS.map(function (k) {
      return '<div class="tabpanel settings__panel" role="tabpanel" id="set-panel-' + k + '" aria-labelledby="set-tab-' + k + '" tabindex="0"' + (k === lastTab ? "" : " hidden") + ">" + panels[k] + "</div>";
    }).join("");
  }

  function askNotifications(dlg, key, input) {
    /* The request names the reason first; the OS prompt itself is simulated. */
    ui.confirm({ title: t("app.settings.notify.askTitle"), body: t("app.settings.notify.askBody"), confirmLabel: t("app.settings.notify.allow"), cancelLabel: t("app.settings.notify.dontAllow") })
      .then(function (yes) {
        setPref("notifyPermission", yes ? "granted" : "denied");
        if (yes) setPref("notify." + key, true);
        redrawNotify(dlg, "notify-" + key);
      });
    input.checked = false;
  }
  function redrawNotify(dlg, focusId) {
    var body = dlg.querySelector("#notify-body");
    if (!body) return;
    body.innerHTML = notifyHtml();
    var target = focusId ? body.querySelector("#" + focusId) : null;
    if (target) target.focus();
  }

  screens.openSettings = function (tab) {
    if (doc.getElementById("settings-title")) return;
    if (TABS.indexOf(tab) >= 0) lastTab = tab;
    var dlg = sh.dialogShell("settings", t("app.settings.title"), settingsBody(), closeButton(false), "dialog--lg settings");
    ui.init(dlg);
    ui.tabs(dlg.querySelector('[role="tablist"]'));
    dlg.querySelector('[role="tablist"]').addEventListener("change", function (e) { lastTab = e.detail.value; });
    dlg.querySelectorAll("[data-setting]").forEach(function (group) {
      group.addEventListener("change", function (e) { settings.set(group.getAttribute("data-setting"), e.detail.value); });
    });
    dlg.addEventListener("change", function (e) {
      var input = e.target;
      if (!input.matches || !input.matches(".switch__input")) return;
      if (input.id === "set-auto-update") { setPref("autoUpdate", input.checked); return; }
      var key = input.id.replace("notify-", "");
      var perm = pref("notifyPermission", "unasked");
      if (input.checked && perm === "unasked") { askNotifications(dlg, key, input); return; }
      if (input.checked && perm === "denied") { input.checked = false; sh.say(t("app.settings.notify.deniedTitle")); return; }
      setPref("notify." + key, input.checked);
    });
    dlg.addEventListener("click", function (e) {
      if (e.target.closest("[data-check-updates]")) sh.checkUpdates();
      else if (e.target.closest("[data-reveal-logs]")) ui.toast({ title: t("app.settings.privacy.revealed"), description: t("app.sim.note") });
      else if (e.target.closest("[data-notify='open']")) {
        /* Simulated: the person turns notifications back on in the OS settings. */
        setPref("notifyPermission", "unasked");
        redrawNotify(dlg, "notify-approval");
        ui.toast({ title: t("app.settings.notify.reset"), description: t("app.sim.note") });
      }
    });
    ui.openDialog(dlg, { removeOnClose: true });
    var current = dlg.querySelector('[role="tab"][aria-selected="true"]');
    if (current) current.focus();
  };

  /* ------------------------------------------------------------------------
     Add Project
     The real app opens the system folder picker. Here a short list stands in
     for it, including the two ways it can fail.
     ------------------------------------------------------------------------ */
  var PICKS = [
    { path: "~/Developer/quill-editor", name: "quill-editor", branch: "main", kind: "ok" },
    { path: "~/Developer/tidewater-api", name: "tidewater-api", branch: "develop", kind: "ok" },
    { path: "~/Documents/meeting-notes", name: "meeting-notes", kind: "nogit" },
    { path: "~/Library/Mail", name: "Mail", kind: "refused" }
  ];
  var pickSeq = 0;

  /** opts.reselect: project whose folder access is being granted again. */
  screens.openAddProject = function (opts) {
    opts = opts || {};
    var again = opts.reselect || null;
    var rows = again ? [{ path: again.cwd, name: again.name, kind: "regrant" }].concat(PICKS.slice(3)) : PICKS;
    var dlg = sh.dialogShell("add-project", t(again ? "app.add.againTitle" : "app.add.title"),
      '<p class="field__hint">' + esc(t("app.add.sim")) + "</p>" +
      '<fieldset class="picker"><legend class="field__label">' + esc(t("app.add.legend")) + "</legend>" +
      rows.map(function (r, i) {
        return '<label class="picker__row"><input type="radio" class="check__input" name="folder" value="' + i + '"' + (i === 0 ? " checked autofocus" : "") + ">" + icon("project") +
          '<span class="list__text"><span class="list__title mono" data-no-l10n>' + esc(r.path) + '</span><span class="list__sub">' + esc(t("app.add.kind." + r.kind)) + "</span></span></label>";
      }).join("") + "</fieldset>" +
      '<p class="field__error" id="add-error" role="alert" hidden>' + icon("alert", { size: "sm" }) + "<span></span></p>",
      '<button type="button" class="btn" data-close>' + esc(t("action.cancel")) + '</button><button type="submit" class="btn btn--primary" value="confirm">' + esc(t(again ? "app.add.grant" : "app.add.submit")) + "</button>");
    var err = dlg.querySelector("#add-error");
    function fail(key, params) {
      err.hidden = false;
      err.lastElementChild.textContent = t(key, params);
    }
    dlg.addEventListener("change", function () { err.hidden = true; });
    dlg.querySelector("form").addEventListener("submit", function (e) {
      if (!e.submitter || e.submitter.value !== "confirm") return;
      var pick = rows[+dlg.querySelector('input[name="folder"]:checked').value];
      if (pick.kind === "nogit") { e.preventDefault(); fail("app.add.errNoGit"); return; }
      if (pick.kind === "refused") { e.preventDefault(); fail("app.add.errRefused", { os: t("app.os." + platform()), path: pick.path }); return; }
      if (pick.kind === "ok" && mock.projects.some(function (p) { return p.cwd === pick.path && sh.inWorkspace(p.id); })) { e.preventDefault(); fail("app.add.errDuplicate", { name: pick.name }); }
    });
    ui.openDialog(dlg, {
      removeOnClose: true,
      onClose: function (value) {
        if (value !== "confirm") return;
        var pick = rows[+dlg.querySelector('input[name="folder"]:checked').value];
        if (pick.kind === "regrant") {
          settings.set("state", "success");
          ui.toast({ variant: "success", title: t("app.add.granted", { name: again.name }) });
          return;
        }
        var existing = mock.projects.filter(function (p) { return p.cwd === pick.path; })[0];
        var p = existing || { id: "u" + Date.now().toString(36) + ++pickSeq, name: pick.name, repo: "local/" + pick.name, branch: pick.branch, cwd: pick.path, status: "inactive" };
        if (!existing) {
          sh.addProjectRecord(p);
          sh.data.projects.push({ id: p.id, name: p.name, repo: p.repo, branch: p.branch, cwd: p.cwd, status: "inactive" });
          sh.saveData();
        }
        sh.renderAll();
        sh.focusProject(p.id, true);
        var target = sh.graphTarget();
        if (target) target.focus();
        ui.toast({ variant: "success", title: t("app.add.added", { name: p.name }), description: t("app.add.addedDesc") });
      }
    });
  };

  /* ------------------------------------------------------------------------
     Small dialogs
     ------------------------------------------------------------------------ */
  screens.acts["choose-again"] = function () {
    var p = sh.focusedProject();
    if (p) screens.openAddProject({ reselect: p });
  };

  screens.acts["allow-help"] = function () {
    var os = platform();
    var p = sh.focusedProject();
    var steps = [1, 2, 3].map(function (n) { return "<li>" + esc(t("app.help.access." + os + "." + n, { path: p ? p.cwd : "" })) + "</li>"; }).join("");
    var dlg = sh.dialogShell("allow-help", t("app.help.access.title"),
      "<p>" + esc(t("app.help.access.lead")) + '</p><ol class="steps">' + steps + '</ol><p class="field__hint">' + esc(t("app.help.access.note")) + "</p>", closeButton(true));
    ui.openDialog(dlg, { removeOnClose: true });
  };

  screens.acts["release-notes"] = function () {
    var dlg = sh.dialogShell("release-notes", t("app.notes.title"),
      '<p class="field__hint">' + esc(t("app.notes.sample")) + '</p><ul class="steps">' + [1, 2, 3].map(function (n) { return "<li>" + esc(t("app.notes." + n)) + "</li>"; }).join("") + "</ul>", closeButton(true));
    ui.openDialog(dlg, { removeOnClose: true });
  };
})(window);
