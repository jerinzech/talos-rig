// SPDX-License-Identifier: Apache-2.0
/* ==========================================================================
   Talos icons
   --------------------------------------------------------------------------
   Inline SVG only. One sprite is injected into the document and referenced
   with <svg class="icon"><use href="#i-name"/></svg>. Nothing is fetched,
   so this works from file:// and offline.

   Rules
   - 16x16 grid, 1.5 stroke, round caps and joins, currentColor.
   - Decorative icons get aria-hidden="true". An icon-only button carries
     its name in aria-label and shows it in a tooltip.
   - Directional icons (chevrons, arrows, undo/redo, enter) take the class
     "icon--flip" so they mirror in RTL.
   - Status glyphs (s-*) use a 12x12 grid and differ by silhouette.
   ========================================================================== */
(function (global) {
  "use strict";

  var Talos = (global.Talos = global.Talos || {});

  /* name: inner SVG markup on a 16x16 grid */
  var ICONS = {
    "chevron-right": '<path d="M6 3.5 10.5 8 6 12.5"/>',
    "chevron-left": '<path d="M10 3.5 5.5 8 10 12.5"/>',
    "chevron-down": '<path d="M3.5 6 8 10.5 12.5 6"/>',
    "chevron-up": '<path d="M3.5 10 8 5.5 12.5 10"/>',
    "arrow-up": '<path d="M8 13V3M4 7l4-4 4 4"/>',
    "arrow-down": '<path d="M8 3v10M4 9l4 4 4-4"/>',
    "arrow-right": '<path d="M3 8h10M9 4l4 4-4 4"/>',
    close: '<path d="M4 4l8 8M12 4l-8 8"/>',
    check: '<path d="M3 8.5 6.5 12 13 4.5"/>',
    plus: '<path d="M8 3v10M3 8h10"/>',
    minus: '<path d="M3 8h10"/>',
    search: '<circle cx="7" cy="7" r="4.25"/><path d="M10.2 10.2 13.5 13.5"/>',
    command:
      '<path d="M5.5 5.5h5v5h-5zM5.5 5.5V4A1.5 1.5 0 1 0 4 5.5h1.5M10.5 5.5H12A1.5 1.5 0 1 0 10.5 4v1.5M10.5 10.5V12a1.5 1.5 0 1 0 1.5-1.5h-1.5M5.5 10.5H4A1.5 1.5 0 1 0 5.5 12v-1.5"/>',
    terminal: '<rect x="1.75" y="2.75" width="12.5" height="10.5" rx="2"/><path d="M4.5 6.25 6.75 8 4.5 9.75M8.25 10h3"/>',
    agent: '<rect x="2.75" y="5.25" width="10.5" height="7.5" rx="2"/><path d="M8 5.25V2.75M6 8.5v1.25M10 8.5v1.25"/><path d="M8 2.5v.01" stroke-width="2.25"/>',
    subagent: '<path d="M4 3v5.5a2 2 0 0 0 2 2h6M9.5 8l2.5 2.5L9.5 13"/>',
    project:
      '<path d="M1.75 4.5A1.5 1.5 0 0 1 3.25 3H6l1.5 1.75h5.25a1.5 1.5 0 0 1 1.5 1.5v5.25a1.5 1.5 0 0 1-1.5 1.5h-9.5a1.5 1.5 0 0 1-1.5-1.5z"/>',
    branch:
      '<circle cx="4.5" cy="3.75" r="1.5"/><circle cx="4.5" cy="12.25" r="1.5"/><circle cx="11.5" cy="5.25" r="1.5"/><path d="M4.5 5.25v5.5M11.5 6.75v.5a2 2 0 0 1-2 2h-3a2 2 0 0 0-2 1.5"/>',
    board: '<rect x="2.25" y="2.75" width="3" height="10.5" rx="0.75"/><rect x="6.5" y="2.75" width="3" height="6.5" rx="0.75"/><rect x="10.75" y="2.75" width="3" height="8.5" rx="0.75"/>',
    graph: '<circle cx="8" cy="3.5" r="1.5"/><circle cx="3.5" cy="12" r="1.5"/><circle cx="12.5" cy="12" r="1.5"/><path d="M7.25 4.8 4.25 10.7M8.75 4.8l3 5.9"/>',
    bell: '<path d="M4 11.5v-4a4 4 0 0 1 8 0v4l1 1.25H3zM6.75 14.25h2.5"/>',
    alert: '<path d="M8 2.5 14.25 13H1.75zM8 6.5v3"/><path d="M8 11.25v.01" stroke-width="2"/>',
    error: '<circle cx="8" cy="8" r="6.25"/><path d="M5.75 5.75l4.5 4.5M10.25 5.75l-4.5 4.5"/>',
    info: '<circle cx="8" cy="8" r="6.25"/><path d="M8 7.5v3.25"/><path d="M8 5.25v.01" stroke-width="2"/>',
    "check-circle": '<circle cx="8" cy="8" r="6.25"/><path d="M5.25 8.25l2 2 3.5-4.25"/>',
    clock: '<circle cx="8" cy="8" r="6.25"/><path d="M8 4.75V8l2.25 1.5"/>',
    play: '<path d="M5 3.25v9.5L12.5 8z"/>',
    pause: '<path d="M5.5 3.5v9M10.5 3.5v9"/>',
    stop: '<rect x="3.75" y="3.75" width="8.5" height="8.5" rx="1.5"/>',
    refresh: '<path d="M13 8a5 5 0 1 1-1.5-3.55M13 2.75V5.5h-2.75"/>',
    trash:
      '<path d="M2.75 4.5h10.5M6 4.5V3h4v1.5M4.25 4.5l.6 7.85A1.25 1.25 0 0 0 6.1 13.5h3.8a1.25 1.25 0 0 0 1.25-1.15l.6-7.85M6.75 7v4M9.25 7v4"/>',
    more: '<path d="M3.5 8v.01M8 8v.01M12.5 8v.01" stroke-width="2.25"/>',
    "sidebar-left": '<rect x="1.75" y="2.75" width="12.5" height="10.5" rx="2"/><path d="M6 2.75v10.5"/>',
    "sidebar-right": '<rect x="1.75" y="2.75" width="12.5" height="10.5" rx="2"/><path d="M10 2.75v10.5"/>',
    external: '<path d="M9 2.75h4.25V7M13.25 2.75 7.5 8.5M11.5 9.5v2.75a1 1 0 0 1-1 1H3.75a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1H6.5"/>',
    link: '<path d="M6.75 9.25a2.75 2.75 0 0 0 3.9 0l2-2a2.75 2.75 0 0 0-3.9-3.9l-.75.75M9.25 6.75a2.75 2.75 0 0 0-3.9 0l-2 2a2.75 2.75 0 0 0 3.9 3.9l.75-.75"/>',
    copy: '<rect x="5.25" y="5.25" width="8" height="8" rx="1.5"/><path d="M10.75 5.25V4A1.25 1.25 0 0 0 9.5 2.75H4A1.25 1.25 0 0 0 2.75 4v5.5A1.25 1.25 0 0 0 4 10.75h1.25"/>',
    settings: '<path d="M2.5 4.75h5.75M11.75 4.75h1.75M2.5 11.25h1.75M7.75 11.25h5.75"/><circle cx="10" cy="4.75" r="1.75"/><circle cx="6" cy="11.25" r="1.75"/>',
    keyboard: '<rect x="1.5" y="3.75" width="13" height="8.5" rx="1.5"/><path d="M5 9.75h6"/><path d="M4.25 6.75v.01M6.75 6.75v.01M9.25 6.75v.01M11.75 6.75v.01" stroke-width="1.75"/>',
    "wifi-off":
      '<path d="M2 2l12 12M4.4 8.2a5.4 5.4 0 0 1 1.9-1.25M11.6 8.2a5.4 5.4 0 0 0-1.2-.9M2 5.75a8.7 8.7 0 0 1 2.3-1.5M14 5.75A8.7 8.7 0 0 0 7.2 3.4M6.3 10.5a2.6 2.6 0 0 1 3.4 0"/><path d="M8 13v.01" stroke-width="2"/>',
    plug: '<path d="M6 2.5v3M10 2.5v3M4.25 5.5h7.5v2.25a3.75 3.75 0 0 1-7.5 0zM8 11.5V14"/>',
    sun: '<circle cx="8" cy="8" r="2.75"/><path d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.6 3.6l1.05 1.05M11.35 11.35l1.05 1.05M3.6 12.4l1.05-1.05M11.35 4.65l1.05-1.05"/>',
    moon: '<path d="M13.25 9.25a5.75 5.75 0 0 1-6.5-6.5 5.75 5.75 0 1 0 6.5 6.5z"/>',
    contrast: '<circle cx="8" cy="8" r="6.25"/><path d="M8 1.75a6.25 6.25 0 0 1 0 12.5z" fill="currentColor"/>',
    filter: '<path d="M2.5 3.5h11L9.25 8.5v4l-2.5 1v-5z"/>',
    sort: '<path d="M5 3v10M2.75 10.75 5 13l2.25-2.25M11 13V3M8.75 5.25 11 3l2.25 2.25"/>',
    grip: '<path d="M6 4v.01M6 8v.01M6 12v.01M10 4v.01M10 8v.01M10 12v.01" stroke-width="2"/>',
    undo: '<path d="M3 6.5h6.5a3.5 3.5 0 0 1 0 7H6M5.5 4 3 6.5 5.5 9"/>',
    redo: '<path d="M13 6.5H6.5a3.5 3.5 0 0 0 0 7H10M10.5 4 13 6.5 10.5 9"/>',
    lock: '<rect x="3.25" y="7" width="9.5" height="6.5" rx="1.5"/><path d="M5.25 7V5a2.75 2.75 0 0 1 5.5 0v2"/>',
    user: '<circle cx="8" cy="5.5" r="2.5"/><path d="M3 13.25a5 5 0 0 1 10 0"/>',
    org: '<path d="M3 13.5v-10a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v10M10 7h2a1 1 0 0 1 1 1v5.5M1.75 13.5h12.5M5.5 5.5h2M5.5 8h2M5.5 10.5h2"/>',
    enter: '<path d="M12.5 3.5v4a2 2 0 0 1-2 2h-7M6 7 3.5 9.5 6 12"/>',
    eye: '<path d="M1.5 8S3.9 3.75 8 3.75 14.5 8 14.5 8 12.1 12.25 8 12.25 1.5 8 1.5 8z"/><circle cx="8" cy="8" r="1.75"/>',
    zap: '<path d="M8.75 1.75 3.5 9h4l-.75 5.25L12.5 7h-4z"/>',
    fit: '<path d="M2.75 6V2.75H6M10 2.75h3.25V6M13.25 10v3.25H10M6 13.25H2.75V10"/>',
    eraser: '<path d="M6.5 13.25 2.6 9.35a1 1 0 0 1 0-1.4l5.6-5.6a1 1 0 0 1 1.4 0l3.8 3.8a1 1 0 0 1 0 1.4l-5.7 5.7zM5.5 5.5l5 5M6.5 13.25h7"/>',
    detach: '<rect x="1.75" y="2.75" width="12.5" height="10.5" rx="2"/><path d="M5.5 8h5"/>',
    layers: '<path d="M8 2.25 14 5.5 8 8.75 2 5.5zM2.5 8.25 8 11.25l5.5-3M2.5 10.75 8 13.75l5.5-3"/>',
    activity: '<path d="M1.75 8.5h2.5l2-5 3.5 9 2-4.5h2.5"/>'
  };

  /* Status glyphs on a 12x12 grid. Silhouettes differ so they read without colour. */
  var STATUS = {
    waiting: '<path d="M6 0.75 11.25 6 6 11.25 0.75 6z" fill="currentColor" stroke="none"/>',
    running: '<path d="M2.25 1.25 11 6 2.25 10.75z" fill="currentColor" stroke="none"/>',
    done: '<path d="M1.75 6.5 4.75 9.5 10.25 2.75" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    idle: '<circle cx="6" cy="6" r="4.25" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    error: '<path d="M2.25 2.25l7.5 7.5M9.75 2.25l-7.5 7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    exited: '<rect x="2" y="2" width="8" height="8" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    starting: '<circle cx="6" cy="6" r="4.25" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2.2 2.25"/>',
    terminal: '<path d="M1.5 3 5 6 1.5 9M6.5 9.5h4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>'
  };

  function buildSprite() {
    var out = '<svg xmlns="http://www.w3.org/2000/svg" id="talos-icon-sprite" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden">';
    Object.keys(ICONS).forEach(function (name) {
      out += '<symbol id="i-' + name + '" viewBox="0 0 16 16">' + ICONS[name] + "</symbol>";
    });
    Object.keys(STATUS).forEach(function (name) {
      out += '<symbol id="s-' + name + '" viewBox="0 0 12 12">' + STATUS[name] + "</symbol>";
    });
    return out + "</svg>";
  }

  function inject() {
    if (document.getElementById("talos-icon-sprite")) return;
    document.body.insertAdjacentHTML("afterbegin", buildSprite());
  }

  var FLIP = { "chevron-right": 1, "chevron-left": 1, "arrow-right": 1, undo: 1, redo: 1, enter: 1, subagent: 1, external: 1, "sidebar-left": 1, "sidebar-right": 1 };

  /** Decorative icon markup. Pass a label to make it a labelled image. */
  function icon(name, opts) {
    opts = opts || {};
    var cls = "icon" + (opts.size ? " icon--" + opts.size : "") + (FLIP[name] ? " icon--flip" : "") + (opts.cls ? " " + opts.cls : "");
    var a11y = opts.label ? 'role="img" aria-label="' + String(opts.label).replace(/"/g, "&quot;") + '"' : 'aria-hidden="true"';
    return '<svg class="' + cls + '" ' + a11y + ' focusable="false"><use href="#i-' + name + '"/></svg>';
  }

  /** Status glyph. The label is always present for assistive tech. */
  function status(kind, label) {
    var text = label ? '<span class="sr-only">' + String(label).replace(/</g, "&lt;") + "</span>" : "";
    return '<span class="status status--' + kind + '"><svg aria-hidden="true" focusable="false"><use href="#s-' + kind + '"/></svg>' + text + "</span>";
  }

  /** Product mark: an orbit ring with the indigo "live block" on it. */
  function logo(label) {
    var a11y = label ? 'role="img" aria-label="' + label + '"' : 'aria-hidden="true"';
    return (
      '<svg class="logo" viewBox="0 0 24 24" ' + a11y + ' focusable="false">' +
      '<path class="logo__ring" d="M13.94 4.76A7.5 7.5 0 1 0 19.24 10.06"/>' +
      '<rect class="logo__block" x="15.05" y="4.45" width="4.5" height="4.5" rx="0.75"/></svg>'
    );
  }

  /** Replace <i data-icon="name"> / <i data-status="kind"> / <i data-logo> placeholders. */
  function hydrate(root) {
    root = root || document;
    root.querySelectorAll("[data-icon]").forEach(function (el) {
      el.outerHTML = icon(el.getAttribute("data-icon"), { size: el.getAttribute("data-size"), label: el.getAttribute("data-label"), cls: el.className });
    });
    root.querySelectorAll("i[data-status]").forEach(function (el) {
      el.outerHTML = status(el.getAttribute("data-status"), el.getAttribute("data-label"));
    });
    root.querySelectorAll("i[data-logo]").forEach(function (el) {
      el.outerHTML = logo(el.getAttribute("data-label"));
    });
  }

  Talos.icons = { names: Object.keys(ICONS), statusNames: Object.keys(STATUS), inject: inject, hydrate: hydrate };
  Talos.icon = icon;
  Talos.status = status;
  Talos.logo = logo;

  if (document.body) inject();
  else document.addEventListener("DOMContentLoaded", inject);
})(window);
