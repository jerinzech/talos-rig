// SPDX-License-Identifier: Apache-2.0
/* ==========================================================================
   Talos test toolbar (prototype harness, not product UI)
   --------------------------------------------------------------------------
   Hidden by default. Toggle with Ctrl + ` (backtick).

   Switches, instantly and without reload:
     platform   macos | windows | linux (default: the OS you are on)
     theme      light | dark | high-contrast
     density    comfortable | compact
     direction  ltr | rtl | pseudo (pseudo-localized, about +30% text)
     state      success | first-run | empty | loading | partial | error |
                offline | denied
     motion     full | reduced
     scale      100 | 125 | 150
     tree       up | down (which way the graph tree grows; an open design
                question, so both can be compared)

   Settings persist in localStorage. URL parameters override them for one
   page load, which makes any combination linkable:
     showcase.html?platform=windows&theme=dark&density=compact&direction=rtl&toolbar=1

   This file is loaded in <head> so attributes are on <html> before first
   paint. The toolbar itself is built once the DOM is ready.

   API
     Talos.settings.get(key) / .set(key, value) / .all()
     Talos.settings.toggleToolbar(force)
     document event "talos:settings-change" { key, value, settings }
   ========================================================================== */
(function (global) {
  "use strict";

  var Talos = (global.Talos = global.Talos || {});
  var doc = document;
  var root = doc.documentElement;
  var STORAGE_KEY = "talos.prototype.settings.v1";

  var OPTIONS = {
    platform: ["macos", "windows", "linux"],
    theme: ["light", "dark", "high-contrast"],
    density: ["comfortable", "compact"],
    direction: ["ltr", "rtl", "pseudo"],
    state: ["success", "first-run", "empty", "loading", "partial", "error", "offline", "denied"],
    motion: ["full", "reduced"],
    scale: ["100", "125", "150"],
    tree: ["up", "down"]
  };

  /* platform, theme and motion start as null = follow the OS until the tester picks one. */
  var DEFAULTS = { platform: null, theme: null, density: "comfortable", direction: "ltr", state: "success", motion: null, scale: "100", tree: "up", toolbar: false };
  var settings = {};
  var overrides = {};
  var bar = null;
  var controls = {};

  function mq(query) { return global.matchMedia ? global.matchMedia(query) : { matches: false, addEventListener: function () {} }; }
  var mqDark = mq("(prefers-color-scheme: dark)");
  var mqContrast = mq("(prefers-contrast: more)");
  var mqMotion = mq("(prefers-reduced-motion: reduce)");

  function systemTheme() { return mqContrast.matches ? "high-contrast" : mqDark.matches ? "dark" : "light"; }
  function systemPlatform() {
    var nav = global.navigator || {};
    var p = String((nav.userAgentData && nav.userAgentData.platform) || nav.platform || "").toLowerCase();
    if (p.indexOf("win") === 0) return "windows";
    if (p.indexOf("linux") >= 0 || p.indexOf("x11") >= 0) return "linux";
    return "macos";
  }
  function systemMotion() { return mqMotion.matches ? "reduced" : "full"; }

  function load() {
    var stored = {};
    try { stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") || {}; } catch (e) { stored = {}; }
    Object.keys(DEFAULTS).forEach(function (k) {
      var v = stored[k];
      settings[k] = k === "toolbar" ? v === true : OPTIONS[k].indexOf(v) >= 0 ? v : DEFAULTS[k];
    });
    var params = new URLSearchParams(global.location.search);
    Object.keys(OPTIONS).forEach(function (k) {
      var v = params.get(k);
      if (v && OPTIONS[k].indexOf(v) >= 0) overrides[k] = v;
    });
    if (params.has("toolbar")) overrides.toolbar = params.get("toolbar") !== "0";
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch (e) { /* storage unavailable */ }
  }

  function get(key) {
    var v = overrides[key] !== undefined ? overrides[key] : settings[key];
    if (key === "platform" && !v) return systemPlatform();
    if (key === "theme" && !v) return systemTheme();
    if (key === "motion" && !v) return systemMotion();
    return v;
  }

  function all() {
    var out = {};
    Object.keys(DEFAULTS).forEach(function (k) { out[k] = get(k); });
    return out;
  }

  function applyAttributes() {
    root.setAttribute("data-platform", get("platform"));
    root.setAttribute("data-theme", get("theme"));
    root.setAttribute("data-density", get("density"));
    root.setAttribute("dir", get("direction") === "rtl" ? "rtl" : "ltr");
    root.setAttribute("data-l10n", get("direction") === "pseudo" ? "pseudo" : "none");
    root.setAttribute("data-screen-state", get("state"));
    root.setAttribute("data-motion", get("motion"));
    root.setAttribute("data-text-scale", get("scale"));
    root.setAttribute("data-tree", get("tree"));
  }

  function syncControls() {
    Object.keys(controls).forEach(function (k) {
      var c = controls[k];
      if (c.tagName === "SELECT") c.value = get(k);
      else if (c._talosUi) c._talosUi.value = get(k);
    });
  }

  function set(key, value) {
    if (key !== "toolbar" && OPTIONS[key].indexOf(value) < 0) return;
    delete overrides[key];
    settings[key] = value;
    save();
    applyAttributes();
    if (key === "direction" && Talos.i18n) Talos.i18n.setPseudo(value === "pseudo");
    syncControls();
    doc.dispatchEvent(new CustomEvent("talos:settings-change", { detail: { key: key, value: get(key), settings: all() } }));
  }

  function reset() {
    overrides = {};
    Object.keys(DEFAULTS).forEach(function (k) { if (k !== "toolbar") settings[k] = DEFAULTS[k]; });
    save();
    applyAttributes();
    if (Talos.i18n) Talos.i18n.setPseudo(false);
    syncControls();
    doc.dispatchEvent(new CustomEvent("talos:settings-change", { detail: { key: "reset", value: null, settings: all() } }));
  }

  /* --- Toolbar UI -------------------------------------------------------- */
  function t(key) { return Talos.t ? Talos.t(key) : key; }
  function esc(s) { return Talos.ui ? Talos.ui.esc(s) : String(s); }

  function segmentedHtml(key) {
    return (
      '<div class="segmented" role="radiogroup" data-setting="' + key + '" aria-label="' + esc(t("test." + key)) + '">' +
      OPTIONS[key].map(function (v) {
        var label = key === "scale" ? v + "%" : t("test." + key + "." + v);
        return '<button type="button" class="segmented__option" role="radio" data-value="' + v + '" aria-checked="' + (get(key) === v ? "true" : "false") + '">' + esc(label) + "</button>";
      }).join("") + "</div>"
    );
  }

  function build() {
    bar = doc.createElement("aside");
    bar.className = "test-toolbar";
    bar.setAttribute("aria-label", t("test.title"));
    bar.setAttribute("data-no-l10n", "");
    bar.hidden = true;
    var groups = ["platform", "theme", "density", "direction", "motion", "scale", "tree"].map(function (key) {
      return '<div class="test-toolbar__group"><span class="test-toolbar__label">' + esc(t("test." + key)) + "</span>" + segmentedHtml(key) + "</div>";
    });
    var stateSelect =
      '<div class="test-toolbar__group"><label class="test-toolbar__label" for="talos-test-state">' + esc(t("test.state")) + "</label>" +
      '<span class="select select--sm"><select class="select__native" id="talos-test-state" data-setting="state">' +
      OPTIONS.state.map(function (v) { return '<option value="' + v + '">' + esc(t("test.state." + v)) + "</option>"; }).join("") +
      "</select>" + (Talos.icon ? Talos.icon("chevron-down", { size: "sm", cls: "select__chevron" }) : "") + "</span></div>";
    bar.innerHTML =
      '<div class="test-toolbar__title">' + (Talos.icon ? Talos.icon("settings", { size: "sm" }) : "") +
      "<span>" + esc(t("test.title")) + "</span><span>\u00b7</span><span>" + esc(t("test.hint")) + "</span></div>" +
      groups.slice(0, 4).join("") + stateSelect + groups.slice(4).join("") +
      '<div class="test-toolbar__group"><span class="test-toolbar__label">&nbsp;</span><div class="row">' +
      '<button type="button" class="btn btn--sm" data-test-reset>' + esc(t("test.reset")) + "</button>" +
      '<button type="button" class="btn btn--sm btn--ghost btn--icon" data-test-close aria-label="' + esc(t("action.close")) + '">' +
      (Talos.icon ? Talos.icon("close", { size: "sm" }) : "\u00d7") + "</button></div></div>";
    doc.body.appendChild(bar);

    bar.querySelectorAll("[data-setting]").forEach(function (el) {
      var key = el.getAttribute("data-setting");
      controls[key] = el;
      if (el.tagName === "SELECT") {
        el.value = get(key);
        el.addEventListener("change", function () { set(key, el.value); });
      } else {
        el._talosUi = Talos.ui.segmented(el);
        el.addEventListener("change", function (e) { set(key, e.detail.value); });
      }
    });
    bar.querySelector("[data-test-reset]").addEventListener("click", reset);
    bar.querySelector("[data-test-close]").addEventListener("click", function () { toggleToolbar(false); });
  }

  /* While a modal dialog is open the rest of the page is inert, so the
     toolbar moves into the dialog to stay usable. */
  function rehome() {
    if (!bar || !Talos.ui) return;
    var host = Talos.ui.topHost();
    if (bar.parentNode !== host) host.appendChild(bar);
  }

  function toggleToolbar(force) {
    if (!bar) return;
    var show = force === undefined ? bar.hidden : !!force;
    bar.hidden = !show;
    settings.toolbar = show;
    delete overrides.toolbar;
    save();
    if (show) rehome();
    doc.dispatchEvent(new CustomEvent("talos:test-toolbar", { detail: { open: show } }));
  }

  /* --- Boot ---------------------------------------------------------------- */
  load();
  applyAttributes();

  function onSystemChange() {
    applyAttributes();
    syncControls();
    doc.dispatchEvent(new CustomEvent("talos:settings-change", { detail: { key: "system", value: null, settings: all() } }));
  }
  [mqDark, mqContrast, mqMotion].forEach(function (m) {
    if (m.addEventListener) m.addEventListener("change", onSystemChange);
  });

  doc.addEventListener("keydown", function (e) {
    if (e.ctrlKey && !e.metaKey && !e.altKey && e.code === "Backquote") {
      e.preventDefault();
      toggleToolbar();
    }
  });

  doc.addEventListener("talos:dialog-change", rehome);

  doc.addEventListener("DOMContentLoaded", function () {
    build();
    if (get("direction") === "pseudo" && Talos.i18n) Talos.i18n.setPseudo(true);
    if (get("toolbar")) toggleToolbar(true);
  });

  Talos.settings = { get: get, set: set, all: all, reset: reset, toggleToolbar: toggleToolbar, options: OPTIONS };
})(window);
