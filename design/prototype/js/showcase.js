// SPDX-License-Identifier: Apache-2.0
/* ==========================================================================
   Showcase page script
   Builds the repetitive specimens from small data tables and wires the live
   demos. Demo copy on this page is documentation, so it is written inline;
   product copy lives in js/strings.js.
   ========================================================================== */
(function () {
  "use strict";

  var T = window.Talos;
  var ui = T.ui;
  var mock = T.mock;
  var icon = T.icon;
  var status = T.status;
  var esc = ui.esc;
  var i18n = T.i18n;
  var doc = document;
  var root = doc.documentElement;

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function setHtml(sel, html) { var el = typeof sel === "string" ? $(sel) : sel; el.innerHTML = html; return el; }

  var STATUS_OF = { running: "running", waiting: "waiting", idle: "idle", error: "error", ghostty: "terminal" };
  var focusedProject = mock.projects[1];
  var focusedSessions = mock.sessions.filter(function (s) { return s.projectId === focusedProject.id; });

  /* --- Shared fragments --------------------------------------------------- */
  function signalsLabel(c) {
    return T.t("signals.approvals", { count: c.approvals }) + ", " + T.t("signals.running", { count: c.running }) + ", " + T.t("signals.done", { count: c.done });
  }

  function signalsSmall(c) {
    function cell(kind, glyph, n) {
      return '<span class="signal signal--' + kind + (n ? "" : " is-zero") + '">' + status(glyph) + "<span>" + i18n.formatNumber(n) + "</span></span>";
    }
    return (
      '<span class="signals" role="img" aria-label="' + esc(signalsLabel(c)) + '" data-no-l10n>' +
      cell("attention", "waiting", c.approvals) + cell("running", "running", c.running) + cell("done", "done", c.done) + "</span>"
    );
  }

  function signalsLarge(c, label) {
    function cell(kind, glyph, n, key) {
      return (
        '<button type="button" class="signal signal--' + kind + (n ? "" : " is-zero") + '" aria-label="' + esc(T.t(key, { count: n })) + '" data-tooltip="' + esc(T.t(key, { count: n })) + '">' +
        status(glyph) + '<span data-no-l10n>' + i18n.formatNumber(n) + "</span></button>"
      );
    }
    return (
      '<div class="signals signals--lg" role="group" aria-label="' + esc(label) + '">' +
      cell("attention", "waiting", c.approvals, "signals.approvals") + cell("running", "running", c.running, "signals.running") + cell("done", "done", c.done, "signals.done") + "</div>"
    );
  }

  function sessionRow(s, o) {
    o = o || {};
    var kind = o.status || STATUS_OF[s.status];
    var project = mock.projectById[s.projectId];
    return (
      '<div class="list__item' + (o.cls ? " " + o.cls : "") + '"' + (o.attrs || "") + ">" +
      status(kind, T.t("status." + kind)) +
      '<span class="list__text"><span class="list__title" data-no-l10n>' + esc(s.name) + '</span><span class="list__sub">' +
      (o.sub ? esc(o.sub) : '<span data-no-l10n>' + esc(mock.driverLabel[s.driver]) + " \u00b7 " + esc(o.showProject ? project.name : s.worktree) + "</span>") + "</span></span>" +
      (s.streaming && !o.noLive ? '<span class="live" role="img" aria-label="' + esc(T.t("status.live")) + '"></span>' : "") +
      '<span class="list__meta" data-no-l10n>' + esc(s.tty) + "</span></div>"
    );
  }

  function projectRow(p, o) {
    o = o || {};
    var c = mock.countsFor(p.id);
    return (
      '<div class="list__item' + (o.cls ? " " + o.cls : "") + '"' + (o.attrs || "") + ">" +
      icon("project") +
      '<span class="list__text"><span class="list__title" data-no-l10n>' + esc(p.name) + '</span><span class="list__sub" data-no-l10n>' + esc(p.branch) + "</span></span>" +
      signalsSmall(c) + "</div>"
    );
  }

  /* --- Overview: theme matrix --------------------------------------------- */
  (function themeMatrix() {
    var names = { light: "Light", dark: "Dark", "high-contrast": "High contrast" };
    var counts = mock.countsFor(focusedProject.id);
    setHtml("#sc-theme-matrix", Object.keys(names).map(function (theme) {
      return (
        '<div class="sc-theme" data-theme="' + theme + '">' +
        '<div class="row"><span class="caps grow">' + names[theme] + "</span>" + signalsSmall(counts) + "</div>" +
        '<div class="cluster"><button type="button" class="btn btn--primary btn--sm">Approve</button><button type="button" class="btn btn--sm">Deny</button>' +
        '<button type="button" class="btn btn--ghost btn--icon btn--sm" aria-label="More actions">' + icon("more", { size: "sm" }) + "</button></div>" +
        '<label class="input-wrap input-wrap--sm">' + icon("search", { size: "sm" }) + '<input class="input" placeholder="Filter sessions" aria-label="Filter sessions (' + names[theme] + ')"></label>' +
        '<div class="panel panel--framed"><div class="list">' +
        sessionRow(focusedSessions[1], { cls: "is-selected" }) + sessionRow(focusedSessions[2]) + sessionRow(focusedSessions[0]) +
        "</div></div>" +
        '<div class="term" data-no-l10n><span class="term__line"><span class="t-magenta">\u276f</span> cargo test --workspace</span>' +
        '<span class="term__line"><span class="t-green">\u2713</span> 42 passed <span class="t-dim">\u00b7 0 failed \u00b7 3.1s</span></span>' +
        '<span class="term__line"><span class="t-magenta">\u276f</span> <span class="term__cursor"></span></span></div>' +
        "</div>"
      );
    }).join(""));
  })();

  /* --- Colour swatches and live contrast ---------------------------------- */
  var COLOUR_GROUPS = [
    ["Surfaces", ["--color-surface-canvas", "--color-surface-panel", "--color-surface-raised", "--color-surface-sunken", "--color-surface-hover", "--color-surface-active", "--color-surface-selected", "--color-surface-overlay", "--color-surface-inverse"]],
    ["Text", ["--color-text-primary", "--color-text-secondary", "--color-text-tertiary", "--color-text-disabled", "--color-text-inverse"]],
    ["Borders and focus", ["--color-border-subtle", "--color-border-default", "--color-border-strong", "--color-focus"]],
    ["Action (neutral primary)", ["--color-action", "--color-action-hover", "--color-action-active", "--color-on-action"]],
    ["Accent: live, focus, links", ["--color-accent", "--color-accent-hover", "--color-accent-active", "--color-on-accent", "--color-accent-text", "--color-accent-subtle", "--color-accent-border"]],
    ["Danger: needs you", ["--color-danger", "--color-danger-hover", "--color-danger-active", "--color-on-danger", "--color-danger-text", "--color-danger-subtle", "--color-danger-border"]],
    ["Warning: running, caution", ["--color-warning", "--color-on-warning", "--color-warning-text", "--color-warning-subtle", "--color-warning-border"]],
    ["Success: completed", ["--color-success", "--color-on-success", "--color-success-text", "--color-success-subtle", "--color-success-border"]],
    ["Terminal", ["--term-bg", "--term-bg-raised", "--term-fg", "--term-dim", "--term-border", "--term-selection", "--term-cursor", "--term-red", "--term-green", "--term-yellow", "--term-blue", "--term-magenta", "--term-cyan", "--term-diff-add-bg", "--term-diff-del-bg"]]
  ];

  var CONTRAST_PAIRS = [
    ["--color-text-primary", "--color-surface-panel", 4.5], ["--color-text-secondary", "--color-surface-panel", 4.5], ["--color-text-tertiary", "--color-surface-panel", 4.5],
    ["--color-text-tertiary", "--color-surface-selected", 4.5], ["--color-text-primary", "--color-surface-hover", 4.5], ["--color-on-action", "--color-action", 4.5],
    ["--color-on-accent", "--color-accent", 4.5], ["--color-accent-text", "--color-surface-raised", 4.5], ["--color-accent-text", "--color-accent-subtle", 4.5],
    ["--color-danger-text", "--color-danger-subtle", 4.5], ["--color-on-danger", "--color-danger", 4.5], ["--color-warning-text", "--color-warning-subtle", 4.5],
    ["--color-success-text", "--color-success-subtle", 4.5], ["--color-text-inverse", "--color-surface-inverse", 4.5],
    ["--term-fg", "--term-bg", 4.5], ["--term-dim", "--term-bg", 4.5], ["--term-green", "--term-diff-add-bg", 4.5], ["--term-red", "--term-diff-del-bg", 4.5],
    ["--color-border-strong", "--color-surface-raised", 3], ["--color-focus", "--color-surface-panel", 3], ["--signal-attention", "--color-surface-panel", 3],
    ["--signal-running", "--color-surface-panel", 3], ["--signal-done", "--color-surface-panel", 3], ["--signal-live", "--color-surface-panel", 3], ["--graph-edge", "--color-surface-sunken", 3]
  ];

  var probe = doc.createElement("span");
  probe.hidden = true;
  doc.body.appendChild(probe);

  function rgbOf(token) {
    probe.style.color = "var(" + token + ")";
    var m = getComputedStyle(probe).color.match(/[\d.]+/g) || [0, 0, 0];
    return [parseFloat(m[0]), parseFloat(m[1]), parseFloat(m[2])];
  }
  function hexOf(token) {
    return "#" + rgbOf(token).map(function (v) { return Math.round(v).toString(16).padStart(2, "0"); }).join("");
  }
  function luminance(rgb) {
    var c = rgb.map(function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function ratio(a, b) {
    var x = luminance(rgbOf(a));
    var y = luminance(rgbOf(b));
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }

  function renderColours() {
    setHtml("#sc-colours", COLOUR_GROUPS.map(function (g) {
      return (
        '<div class="stack stack--sm"><div class="caps">' + esc(g[0]) + '</div><div class="sc-grid sc-grid--tight">' +
        g[1].map(function (tok) {
          return (
            '<div class="sc-swatch"><span class="sc-swatch__chip" style="background-color:var(' + tok + ')"></span>' +
            '<span class="sc-swatch__text" data-no-l10n><span class="mono">' + tok + '</span><span class="sc-cap">' + hexOf(tok) + "</span></span></div>"
          );
        }).join("") + "</div></div>"
      );
    }).join(""));

    setHtml("#sc-contrast tbody", CONTRAST_PAIRS.map(function (p) {
      var r = ratio(p[0], p[1]);
      var ok = r >= p[2];
      var sample = p[2] === 3 ? "\u25a0\u25a0" : "Aa";
      return (
        '<tr><td><span class="sc-sample" style="color:var(' + p[0] + ");background-color:var(" + p[1] + ')" data-no-l10n>' + sample + "</span></td>" +
        '<td class="mono" data-no-l10n>' + p[0] + '</td><td class="mono" data-no-l10n>' + p[1] + "</td>" +
        '<td class="mono num" data-no-l10n>' + r.toFixed(2) + ':1</td><td class="mono" data-no-l10n>' + p[2] + ":1</td>" +
        '<td><span class="badge ' + (ok ? "badge--success" : "badge--danger") + '">' + (ok ? icon("check", { size: "xs" }) + "Pass" : icon("close", { size: "xs" }) + "Fail") + "</span></td></tr>"
      );
    }).join(""));
  }

  /* --- Typography ----------------------------------------------------------- */
  var TYPE_SCALE = [
    ["xs", "Badges, status bar, captions"], ["sm", "Secondary text, table cells"], ["md", "Body and controls"], ["lg", "Palette input, section titles"],
    ["xl", "Dialog titles"], ["2xl", "Onboarding headings"], ["3xl", "Page title"]
  ];

  function renderType() {
    var base = parseFloat(getComputedStyle(root).fontSize);
    function px(token) { return Math.round(ui.cssPx(token) * 100) / 100; }
    var rows = TYPE_SCALE.map(function (row) {
      return (
        '<tr><td class="mono" data-no-l10n>--text-' + row[0] + '</td><td class="mono num" data-no-l10n>' + px("--text-" + row[0]) + " / " + px("--leading-" + row[0]) + "px</td>" +
        '<td><span style="font-size:var(--text-' + row[0] + ");line-height:var(--leading-" + row[0] + ')">' + esc(row[1]) + "</span></td></tr>"
      );
    });
    rows.push(
      '<tr><td class="mono" data-no-l10n>--text-term</td><td class="mono num" data-no-l10n>' + px("--text-term") + " / " + px("--leading-term") + "px</td>" +
      '<td><span class="mono" style="font-size:var(--text-term);line-height:var(--leading-term)" data-no-l10n>\u276f cargo test --workspace  # terminal text</span></td></tr>'
    );
    setHtml("#sc-type tbody", rows.join(""));
    void base;
  }

  /* --- Spacing, radii, motion, density -------------------------------------- */
  (function spacing() {
    var tokens = ["0-5", "1", "1-5", "2", "3", "4", "5", "6", "8", "10", "12", "16"];
    setHtml("#sc-spacing", tokens.map(function (s) {
      var name = "--space-" + s;
      return '<div class="row"><span class="mono sc-narrow" data-no-l10n>' + name + " \u00b7 " + ui.cssPx(name) + 'px</span><span class="sc-ruler" style="inline-size:var(' + name + ')"></span></div>';
    }).join(""));

    var radii = ["xs", "sm", "md", "lg", "xl", "full"];
    var uses = { xs: "checkboxes, live block", sm: "rows, menu items, badges", md: "buttons, inputs, nodes", lg: "menus, toasts, panels", xl: "dialogs, palette", full: "pills, switches" };
    setHtml("#sc-radii",
      radii.map(function (r) {
        return '<div class="sc-item"><div class="sc-box" style="border-radius:var(--radius-' + r + ')"></div><span class="sc-cap">--radius-' + r + '</span><span class="sc-cap">' + uses[r] + "</span></div>";
      }).join("") +
      ["1", "2", "3"].map(function (b) {
        return '<div class="sc-item"><div class="sc-box" style="border-width:var(--border-' + b + ')"></div><span class="sc-cap">--border-' + b + "</span></div>";
      }).join("")
    );
  })();

  function renderMotion() {
    var names = ["fast", "base", "slow", "slower"];
    var uses = { fast: "hover, focus, panel collapse", base: "menus, dialogs", slow: "toasts, progress", slower: "large layout changes" };
    var wasOn = !!$("#sc-motion .is-on");
    setHtml("#sc-motion", names.map(function (n) {
      var raw = getComputedStyle(root).getPropertyValue("--duration-" + n).trim();
      return (
        '<div class="row"><span class="mono sc-narrow" data-no-l10n>--duration-' + n + " \u00b7 " + raw + '</span><div class="sc-track grow' + (wasOn ? " is-on" : "") + '" style="--d:var(--duration-' + n + ')"><span class="sc-runner"></span></div>' +
        '<span class="sc-cap sc-narrow">' + uses[n] + "</span></div>"
      );
    }).join(""));
  }

  $("#sc-motion-play").addEventListener("click", function () {
    $$("#sc-motion .sc-track").forEach(function (el) { el.classList.toggle("is-on"); });
  });

  (function density() {
    var rows = focusedSessions.slice(0, 4).map(function (s) { return sessionRow(s); }).join("");
    setHtml("#sc-density-a", rows);
    setHtml("#sc-density-b", rows);
  })();

  /* --- Icons and status ------------------------------------------------------- */
  setHtml("#sc-icons", T.icons.names.map(function (n) {
    return '<span class="sc-icon-cell" data-no-l10n>' + icon(n) + "<span>" + n + "</span></span>";
  }).join(""));

  (function statusRows() {
    var rows = [
      ["waiting", "Needs your approval before it can continue.", "--signal-attention (danger)"],
      ["running", "Working. Counted in the amber total.", "--signal-running (warning)"],
      ["done", "Finished. Tasks count in the green total.", "--signal-done (success)"],
      ["idle", "Ready, nothing to do.", "--signal-idle (neutral)"],
      ["error", "Failed, crashed or lost its network.", "--signal-attention (danger)"],
      ["exited", "The process ended. Can be restarted.", "--signal-idle (neutral)"],
      ["starting", "Launching the harness or shell.", "--signal-idle (neutral)"],
      ["terminal", "A Ghostty shell, not an agent.", "--color-text-secondary"]
    ];
    setHtml("#sc-status-rows", rows.map(function (r) {
      return "<tr><td>" + status(r[0]) + "</td><td>" + esc(T.t("status." + r[0])) + "</td><td>" + esc(r[1]) + '</td><td class="mono" data-no-l10n>' + esc(r[2]) + "</td></tr>";
    }).join(""));
  })();

  function renderSignals() {
    var c = mock.countsFor(focusedProject.id);
    var allC = mock.countsFor(null);
    setHtml("#sc-signals",
      '<div class="sc-item">' + signalsSmall(c) + '<span class="sc-cap">.signals \u00b7 project row</span></div>' +
      '<div class="sc-item">' + signalsSmall({ approvals: 0, running: 2, done: 0 }) + '<span class="sc-cap">zero counts dim</span></div>' +
      '<div class="sc-item">' + signalsLarge(c, "Counts for this project") + '<span class="sc-cap">.signals--lg \u00b7 scope: project</span></div>' +
      '<div class="sc-item">' + signalsLarge(allC, "Counts for all projects") + '<span class="sc-cap">.signals--lg \u00b7 scope: user</span></div>' +
      '<div class="sc-item">' + signalsLarge({ approvals: 0, running: 0, done: 0 }, "Counts for an empty project") + '<span class="sc-cap">all zero</span></div>'
    );
    setHtml("#sc-statusbar-signals", signalsSmall(c));
  }

  /* --- Buttons ------------------------------------------------------------------ */
  (function buttonMatrix() {
    var variants = [["Secondary", "btn"], ["Primary", "btn btn--primary"], ["Ghost", "btn btn--ghost"], ["Danger", "btn btn--danger"], ["Danger quiet", "btn btn--danger-quiet"]];
    var states = [["Default", "", ""], ["Hover", "is-hover", ""], ["Focus", "is-focus", ""], ["Active", "is-active", ""], ["Selected", "is-selected", ' aria-pressed="true"'], ["Disabled", "", " disabled"], ["Loading", "is-loading", ' aria-busy="true"']];
    var head = "<thead><tr><td></td>" + states.map(function (s) { return '<th scope="col">' + s[0] + "</th>"; }).join("") + "</tr></thead>";
    var body = variants.map(function (v, vi) {
      return (
        '<tr><th scope="row">' + v[0] + "</th>" +
        states.map(function (s, si) {
          var first = vi === 0 && si === 0;
          /* Selected is a toggle state; primary and danger buttons are never toggles. */
          if (s[0] === "Selected" && (vi === 1 || vi === 3)) return '<td><span class="sc-cap">n/a</span></td>';
          return (
            '<td><button type="button" class="' + v[1] + " " + s[1] + '"' + s[2] + (first ? "" : ' tabindex="-1"') + ">" +
            '<span class="spinner spinner--sm btn__spinner" aria-hidden="true"></span>' + icon("zap") + '<span class="btn__label">Dispatch</span></button></td>'
          );
        }).join("") + "</tr>"
      );
    }).join("");
    setHtml("#sc-button-matrix", head + "<tbody>" + body + "</tbody>");
  })();

  $("#sc-toggle").addEventListener("click", function () {
    this.setAttribute("aria-pressed", this.getAttribute("aria-pressed") === "true" ? "false" : "true");
  });

  $("#sc-load-btn").addEventListener("click", function () {
    var btn = this;
    if (btn.getAttribute("aria-busy") === "true") return;
    btn.setAttribute("aria-busy", "true");
    setTimeout(function () {
      btn.removeAttribute("aria-busy");
      ui.toast({ variant: "success", title: "Agent dispatched", description: "\u201cRotate JWKS keys\u201d moved to Building." });
    }, 1200);
  });

  /* --- Inputs --------------------------------------------------------------------- */
  (function inputs() {
    var n = 0;
    function field(label, control, extra) {
      return '<div class="field"><label class="field__label" for="sc-in-' + n + '">' + label + "</label>" + control + (extra || "") + "</div>";
    }
    function input(attrs, cls) { n++; return '<input class="input' + (cls ? " " + cls : "") + '" id="sc-in-' + n + '" ' + (attrs || "") + ">"; }
    var cells = [];
    var c;
    c = input('placeholder="wt/feature-name"'); cells.push(field("Worktree", c, '<span class="field__hint">Default, empty</span>'));
    c = input('value="wt/pane-strip"'); cells.push(field("Worktree", c, '<span class="field__hint">Filled</span>'));
    c = input('value="wt/pane-strip" tabindex="-1"', "is-hover"); cells.push(field("Worktree", c, '<span class="field__hint">Hover</span>'));
    c = input('value="wt/pane-strip" tabindex="-1"', "is-focus"); cells.push(field("Worktree", c, '<span class="field__hint">Focus</span>'));
    c = input('value="wt/pane-strip" disabled'); cells.push(field("Worktree", c, '<span class="field__hint">Disabled</span>'));
    c = input('value="~/Developer/helios-web" readonly'); cells.push(field("Working directory", c, '<span class="field__hint">Read-only</span>'));
    n++;
    cells.push(
      '<div class="field"><label class="field__label" for="sc-in-' + n + '">Worktree <span class="field__required" aria-hidden="true">*</span></label>' +
      '<input class="input" id="sc-in-' + n + '" value="wt/pane strip" aria-invalid="true" aria-describedby="sc-in-' + n + '-err" required>' +
      '<span class="field__error" id="sc-in-' + n + '-err">' + icon("alert", { size: "sm" }) + "<span>Worktree names cannot contain spaces. Try \u201cwt/pane-strip\u201d.</span></span></div>"
    );
    n++;
    cells.push(
      '<div class="field"><label class="field__label" for="sc-in-' + n + '">Repository</label>' +
      '<div class="input-wrap" aria-busy="true"><input class="input" id="sc-in-' + n + '" value="acme/helios-web" aria-describedby="sc-in-' + n + '-hint"><span class="spinner spinner--sm" aria-hidden="true"></span></div>' +
      '<span class="field__hint" id="sc-in-' + n + '-hint">Loading: checking the repository\u2026</span></div>'
    );
    n++;
    cells.push(
      '<div class="field"><label class="field__label" for="sc-in-' + n + '">Filter</label>' +
      '<div class="input-wrap">' + icon("search", { size: "sm" }) + '<input class="input" id="sc-in-' + n + '" type="search" value="refactor">' +
      '<button type="button" class="btn btn--ghost btn--icon btn--sm" aria-label="Clear filter" data-tooltip="Clear filter">' + icon("close", { size: "sm" }) + "</button></div>" +
      '<span class="field__hint">Leading icon and clear button</span></div>'
    );
    c = input('placeholder="Small"', "input--sm"); cells.push(field("Small", c, '<span class="field__hint">24px</span>'));
    n++;
    cells.push(
      '<div class="field"><label class="field__label" for="sc-in-' + n + '">First instruction</label>' +
      '<textarea class="textarea" id="sc-in-' + n + '" placeholder="Describe what this agent should do"></textarea><span class="field__hint">Textarea</span></div>'
    );
    setHtml("#sc-inputs", cells.join(""));
    $("#sc-indeterminate").indeterminate = true;
  })();

  /* --- Lists and tree ---------------------------------------------------------------- */
  (function lists() {
    setHtml("#sc-listbox", mock.projects.slice(0, 6).map(function (p, i) {
      return projectRow(p, { attrs: ' role="option" tabindex="-1" data-value="' + p.id + '" aria-selected="' + (i === 1 ? "true" : "false") + '"' + (i === 4 ? ' aria-disabled="true"' : "") });
    }).join(""));
    ui.listbox($("#sc-listbox"));

    var s = focusedSessions;
    setHtml("#sc-list-states",
      sessionRow(s[0], { sub: "Default" }) + sessionRow(s[1], { cls: "is-hover", sub: "Hover" }) + sessionRow(s[2], { cls: "is-focus", sub: "Focus" }) +
      sessionRow(s[3], { cls: "is-active", sub: "Active (pressed)" }) + sessionRow(s[4], { cls: "is-selected", sub: "Selected" }) +
      sessionRow(s[0], { cls: "is-disabled", sub: "Disabled", noLive: true })
    );
    setHtml("#sc-split-list", mock.projects.slice(0, 8).map(function (p) { return projectRow(p); }).join(""));

    var html = "";
    mock.projects.slice(1, 4).forEach(function (p, pi) {
      var roots = mock.sessions.filter(function (x) { return x.projectId === p.id && !x.parentId; });
      html += '<li class="tree__item" role="treeitem" aria-expanded="' + (pi === 0 ? "true" : "false") + '" data-value="' + p.id + '">' +
        '<div class="tree__row"><span class="tree__twisty">' + icon("chevron-right", { size: "sm" }) + "</span>" + icon("project") +
        '<span class="tree__label" data-no-l10n>' + esc(p.name) + '</span><span class="tree__meta" data-no-l10n>' + roots.length + '</span></div><ul class="tree__group" role="group">';
      roots.forEach(function (r) {
        var kids = mock.sessions.filter(function (x) { return x.parentId === r.id; });
        html += '<li class="tree__item" role="treeitem"' + (kids.length ? ' aria-expanded="true"' : "") + ' data-value="' + r.id + '">' +
          '<div class="tree__row"><span class="tree__twisty">' + (kids.length ? icon("chevron-right", { size: "sm" }) : "") + "</span>" +
          status(STATUS_OF[r.status], T.t("status." + STATUS_OF[r.status])) + '<span class="tree__label" data-no-l10n>' + esc(r.name) + "</span>" +
          (r.streaming ? '<span class="live" role="img" aria-label="' + esc(T.t("status.live")) + '"></span>' : "") +
          '<span class="tree__meta" data-no-l10n>' + esc(r.tty) + "</span></div>";
        if (kids.length) {
          html += '<ul class="tree__group" role="group">' + kids.map(function (k) {
            return '<li class="tree__item" role="treeitem" data-value="' + k.id + '"><div class="tree__row"><span class="tree__twisty"></span>' +
              status(STATUS_OF[k.status], T.t("status." + STATUS_OF[k.status])) + '<span class="tree__label" data-no-l10n>' + esc(k.name) + "</span>" +
              (k.streaming ? '<span class="live" role="img" aria-label="' + esc(T.t("status.live")) + '"></span>' : "") +
              '<span class="tree__meta" data-no-l10n>' + esc(k.tty) + "</span></div></li>";
          }).join("") + "</ul>";
        }
        html += "</li>";
      });
      html += "</ul></li>";
    });
    setHtml("#sc-tree", html);
    ui.tree($("#sc-tree"), { onActivate: function (item) { ui.toast({ title: "Open pane", description: item.querySelector(".tree__label").textContent }); } });
  })();

  /* --- Virtualized table ------------------------------------------------------------- */
  var table;
  (function dataTable() {
    var countEl = $("#sc-table-count");
    var fpsEl = $("#sc-table-fps");
    var wrap = $("#sc-table");
    table = ui.virtualTable({
      wrap: wrap,
      label: "Event bus, sample data",
      rows: mock.largeEvents(10000),
      columns: [
        { key: "timestamp", label: "Time", width: "7.5rem", cls: "is-mono", sortable: true, render: function (r) { return esc(i18n.formatTime(new Date(r.timestamp))); } },
        { key: "project", label: "Project", width: "9.5rem", sortable: true, sortValue: function (r) { return mock.projectById[r.projectId].name; }, render: function (r) { return esc(mock.projectById[r.projectId].name); } },
        { key: "source", label: "Source", width: "10.5rem", sortable: true, sortValue: function (r) { return mock.sessionById[r.agentId].name; }, render: function (r) { return esc(mock.sessionById[r.agentId].name); } },
        { key: "message", label: "Message", render: function (r) { return esc(r.message); } },
        { key: "id", label: "ID", width: "5.5rem", cls: "is-num", sortable: true, sortValue: function (r) { return parseInt(r.id.slice(1), 10); } }
      ],
      describeRow: function (r) { return mock.sessionById[r.agentId].name + ": " + r.message; },
      onActivate: function (r) { ui.toast({ title: "Jump to source", description: mock.sessionById[r.agentId].name + " \u00b7 " + mock.sessionById[r.agentId].tty }); },
      onRender: function (info) { countEl.textContent = info.total ? T.t("table.rendered", { rendered: info.rendered, total: info.total }) : ""; },
      onRetry: function () {
        table.setState("loading");
        setTimeout(function () { table.setState("ready"); $("#sc-table-state")._talosUi.value = "ready"; }, 900);
      }
    });

    /* Rough frame-rate readout while scrolling. */
    var sampling = false;
    wrap.addEventListener("scroll", function () {
      if (sampling) return;
      sampling = true;
      var frames = 0;
      var start = performance.now();
      (function tick(now) {
        frames++;
        if (now - start < 500) requestAnimationFrame(tick);
        else { fpsEl.textContent = "~" + Math.round((frames * 1000) / (now - start)) + " fps while scrolling"; sampling = false; }
      })(start);
    }, { passive: true });
  })();

  /* --- Menus ------------------------------------------------------------------------- */
  function say(item) { ui.toast({ title: "Command run", description: item.label }); }

  function sessionMenu() {
    return [
      { label: "Open Pane", icon: "terminal", shortcut: "key:open", onSelect: say },
      { label: "Detach Pane", icon: "detach", shortcut: "key:detach", onSelect: say },
      { type: "separator" },
      { label: "Interrupt", icon: "stop", shortcut: "key:interrupt", onSelect: say },
      { label: "Resume", icon: "play", disabled: true },
      { label: "Clear Pane", icon: "eraser", onSelect: say },
      { type: "separator" },
      { label: "Move Pane", icon: "layers", submenu: [{ label: "Move Left", onSelect: say }, { label: "Move Right", onSelect: say }] },
      { label: "Copy", icon: "copy", submenu: [{ label: "PTY Device", onSelect: say }, { label: "Working Directory", onSelect: say }, { label: "Link to Session", onSelect: say }] },
      { type: "separator" },
      { label: "End Session\u2026", icon: "trash", danger: true, onSelect: confirmEnd }
    ];
  }

  function confirmEnd() {
    ui.confirm({
      danger: true, title: "End \u201crefactor agent\u201d?", confirmLabel: "End session",
      body: "The process on pts/03 will be stopped. Its transcript stays available until you close the pane. This cannot be undone."
    }).then(function (ok) {
      ui.toast(ok ? { variant: "success", title: "Session ended", description: "refactor agent \u00b7 pts/03" } : { title: "Nothing was changed" });
    });
  }

  ui.menuButton($("#sc-menu-btn"), sessionMenu);
  ui.contextMenu($("#sc-context"), sessionMenu);

  ui.menubar($("#sc-menubar"), [
    { label: "Talos", app: true, items: [{ label: "About Talos", onSelect: say }, { label: "Check for Updates\u2026", onSelect: say }, { type: "separator" }, { label: "Settings\u2026", shortcut: "key:settings", onSelect: say }, { type: "separator" }, { label: "Quit Talos", shortcut: "key:quit", onSelect: say }] },
    { label: "File", items: [{ label: "Add Project\u2026", onSelect: say }, { label: "Spawn Agent\u2026", shortcut: "key:spawn-agent", onSelect: say }, { label: "New Terminal", shortcut: "key:new-terminal", onSelect: say }, { type: "separator" }, { label: "Detach Pane", shortcut: "key:detach", onSelect: say }, { label: "End Session\u2026", danger: true, onSelect: confirmEnd }] },
    { label: "Edit", items: [{ label: "Undo", shortcut: "key:undo", onSelect: say }, { label: "Redo", shortcut: "key:redo", disabled: true }, { type: "separator" }, { label: "Copy", shortcut: "key:copy", onSelect: say }, { label: "Paste", shortcut: "key:paste", onSelect: say }, { label: "Clear Pane", onSelect: say }] },
    { label: "View", items: function () {
      var s = T.settings.all();
      function radio(key, value, label) { return { type: "radio", label: label, checked: s[key] === value, onSelect: function () { T.settings.set(key, value); } }; }
      return [
        { label: "Command Palette", shortcut: "key:palette", onSelect: openPalette }, { label: "Graph Focus", shortcut: "key:graph-focus", onSelect: say }, { type: "separator" },
        { type: "checkbox", label: "Left Rail", shortcut: "key:rail-left", checked: true, onSelect: say }, { type: "checkbox", label: "Right Rail", shortcut: "key:rail-right", checked: true, onSelect: say }, { type: "separator" },
        { label: "Theme", submenu: [radio("theme", "light", "Light"), radio("theme", "dark", "Dark"), radio("theme", "high-contrast", "High Contrast")] },
        { label: "Density", submenu: [radio("density", "comfortable", "Comfortable"), radio("density", "compact", "Compact")] },
        { label: "Text Size", submenu: [radio("scale", "100", "100%"), radio("scale", "125", "125%"), radio("scale", "150", "150%")] }
      ];
    } },
    { label: "Project", items: [{ label: "Open Board", shortcut: "key:board", onSelect: say }, { label: "Focus Router", shortcut: "key:router", onSelect: say }, { type: "separator" }, { type: "heading", label: "Scope" }, { type: "radio", label: "User", onSelect: say }, { type: "radio", label: "Org", onSelect: say }, { type: "radio", label: "Project", checked: true, onSelect: say }] },
    { label: "Session", items: sessionMenu },
    { label: "Window", items: [{ label: "Minimize", shortcut: "key:minimize", onSelect: say }, { label: "Zoom", onSelect: say }, { type: "separator" }, { label: "Focus Next Pane", shortcut: "key:focus-next", onSelect: say }, { label: "Focus Previous Pane", shortcut: "key:focus-prev", onSelect: say }] },
    { label: "Help", items: [{ label: "Keyboard Shortcuts", shortcut: "key:shortcuts", onSelect: say }, { label: "Talos Help", onSelect: say }] }
  ]);

  (function staticMenu() {
    var el = ui.menu.build([
      { type: "heading", label: "Session" },
      { label: "Default", icon: "terminal", shortcut: "key:open" },
      { label: "Hover / active item", icon: "detach", shortcut: "key:detach" },
      { label: "Keyboard focus", icon: "stop", shortcut: "key:interrupt" },
      { label: "Disabled", icon: "play", disabled: true, shortcut: "key:new-terminal" },
      { type: "separator" },
      { type: "checkbox", label: "Checked", checked: true },
      { type: "checkbox", label: "Unchecked" },
      { label: "Submenu", icon: "copy", submenu: [] },
      { type: "separator" },
      { label: "Destructive\u2026", icon: "trash", danger: true }
    ], "Static specimen of menu item states");
    el.classList.add("is-static");
    var items = el.querySelectorAll(".menu__item");
    items[1].classList.add("is-hover");
    items[2].classList.add("is-focus");
    $("#sc-menu-static").appendChild(el);
  })();

  /* --- Dialogs ----------------------------------------------------------------------- */
  (function dialogs() {
    var dlg = $("#sc-dialog");
    var form = $("#sc-dialog-form");
    var name = $("#sc-f-name");
    var err = $("#sc-f-name-err");

    function setError(on) {
      err.hidden = !on;
      if (on) name.setAttribute("aria-invalid", "true");
      else name.removeAttribute("aria-invalid");
    }

    $("#sc-dialog-open").addEventListener("click", function () {
      form.reset();
      setError(false);
      ui.openDialog(dlg, {
        onClose: function (value) {
          if (value !== "confirm") return;
          var label = name.value.trim();
          var toast = ui.toast({ loading: true, title: "Starting \u201c" + label + "\u201d\u2026" });
          setTimeout(function () { toast.update({ variant: "success", title: "\u201c" + label + "\u201d is running", description: "Attached to a new pane on pts/61." }); }, 1100);
        }
      });
    });
    $$("[data-close]", dlg).forEach(function (b) { b.addEventListener("click", function () { dlg.close("cancel"); }); });
    name.addEventListener("input", function () { if (name.value.trim()) setError(false); });
    form.addEventListener("submit", function (e) {
      if (!name.value.trim()) {
        e.preventDefault();
        setError(true);
        name.focus();
      }
    });

    $("#sc-confirm-open").addEventListener("click", confirmEnd);
    $("#sc-approve-open").addEventListener("click", function () {
      var pending = mock.approvals.filter(function (a) { return a.status === "pending"; }).slice(0, 3);
      ui.confirm({
        title: "Approve " + pending.length + " commands?", confirmLabel: "Approve " + pending.length + " commands",
        body: "Each command runs immediately in its own project. Approvals cannot be undone.",
        detailsHtml: '<div class="list" data-no-l10n>' + pending.map(function (a) {
          return '<div class="list__item"><span class="list__text"><span class="list__title mono">' + esc(a.command) + '</span><span class="list__sub">' + esc(mock.projectById[a.projectId].name) + " \u00b7 " + esc(a.agentName) + "</span></span></div>";
        }).join("") + "</div>"
      }).then(function (ok) {
        if (ok) ui.toast({ variant: "success", title: pending.length + " commands approved" });
      });
    });
  })();

  /* --- Command palette --------------------------------------------------------------- */
  function paletteCommands() {
    var out = [];
    function ran(c) { ui.toast({ title: "Command run", description: c.title }); }
    [["New Terminal", "terminal", "key:new-terminal"], ["Spawn Agent\u2026", "agent", "key:spawn-agent"], ["Open Board", "board", "key:board"], ["Focus Router Prompt", "enter", "key:router"],
      ["Toggle Graph Focus", "graph", "key:graph-focus"], ["Next Pending Approval", "alert", "key:next-approval"], ["Toggle Left Rail", "sidebar-left", "key:rail-left"],
      ["Toggle Right Rail", "sidebar-right", "key:rail-right"], ["Keyboard Shortcuts", "keyboard", "key:shortcuts"], ["Settings\u2026", "settings", "key:settings"]
    ].forEach(function (c) { out.push({ group: "Commands", title: c[0], icon: c[1], shortcut: c[2], run: ran }); });
    [["light", "Light", "sun"], ["dark", "Dark", "moon"], ["high-contrast", "High Contrast", "contrast"]].forEach(function (th) {
      out.push({ group: "Appearance", title: "Theme: " + th[1], icon: th[2], keywords: "appearance colour color", run: function () { T.settings.set("theme", th[0]); } });
    });
    [["comfortable", "Comfortable"], ["compact", "Compact"]].forEach(function (d) {
      out.push({ group: "Appearance", title: "Density: " + d[1], icon: "layers", run: function () { T.settings.set("density", d[0]); } });
    });
    mock.projects.forEach(function (p) { out.push({ group: "Projects", title: p.name, subtitle: p.branch, icon: "project", keywords: "switch project " + p.repo, run: ran }); });
    mock.sessions.forEach(function (s) {
      out.push({ group: "Sessions", title: s.name, subtitle: mock.projectById[s.projectId].name + " \u00b7 " + s.tty, icon: s.kind === "ghostty" ? "terminal" : "agent", keywords: s.driver + " " + s.worktree, run: ran });
    });
    return out;
  }

  function openPalette(extra) {
    var o = { commands: paletteCommands };
    if (extra && typeof extra === "object" && !extra.label) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    ui.palette.open(o);
  }

  $("#sc-palette-btn").addEventListener("click", function () { openPalette(); });
  $("#sc-palette-open").addEventListener("click", function () { openPalette(); });
  $("#sc-palette-slow").addEventListener("click", function () { openPalette({ latency: 600 }); });
  $("#sc-palette-empty").addEventListener("click", function () { openPalette({ query: "kubernetes" }); });
  doc.addEventListener("keydown", function (e) {
    /* Cmd+K, Ctrl+K and Ctrl+Shift+K all open the palette here, whatever the platform setting. */
    if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (ui.palette.isOpen()) ui.palette.close();
      else openPalette();
    }
  });

  /* --- Toasts ------------------------------------------------------------------------ */
  var TOASTS = {
    info: { variant: "info", title: "Update ready", description: "Talos 0.4.0 installs when you quit." },
    success: { variant: "success", title: "Card moved to Completed", description: "\u201cVirtualize the event list\u201d" },
    warning: { variant: "warning", title: "You are offline", description: "2 commands are queued and will be sent when the network returns." },
    danger: { variant: "danger", title: "Agent could not start", description: "Codex CLI was not found on your PATH. Check the driver and try again." }
  };

  $$("[data-toast]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var kind = btn.getAttribute("data-toast");
      if (TOASTS[kind]) ui.toast(TOASTS[kind]);
      else if (kind === "undo") {
        ui.toast({ title: "Pane detached", description: "test agent keeps running on pts/02.", action: { label: "Undo", onClick: function () { ui.toast({ variant: "success", title: "Pane restored" }); } } });
      } else if (kind === "loading") {
        var toast = ui.toast({ loading: true, title: "Sending 2 queued commands\u2026" });
        setTimeout(function () { toast.update({ variant: "success", title: "2 queued commands sent" }); }, 1400);
      }
    });
  });

  (function staticToasts() {
    var el = $("#sc-toast-static");
    ["info", "success", "warning", "danger"].forEach(function (kind) {
      var o = TOASTS[kind];
      var iconName = { info: "info", success: "check-circle", warning: "alert", danger: "error" }[kind];
      el.insertAdjacentHTML("beforeend",
        '<div class="sc-item"><div class="toast toast--' + kind + ' is-static" role="group" aria-label="Static specimen: ' + kind + ' toast">' + icon(iconName, { cls: "toast__icon" }) +
        '<div class="toast__body"><div class="toast__title">' + esc(o.title) + '</div><div class="toast__desc">' + esc(o.description) + "</div></div>" +
        '<div class="toast__actions">' + (kind === "success" ? '<button type="button" class="btn btn--sm" tabindex="-1">Undo</button>' : "") +
        '<button type="button" class="btn btn--ghost btn--icon btn--sm" tabindex="-1" aria-label="Dismiss notification">' + icon("close", { size: "sm" }) + "</button></div></div>" +
        '<span class="sc-cap">.toast--' + kind + "</span></div>"
      );
    });
  })();

  /* --- Split panes ------------------------------------------------------------------- */
  (function splits() {
    var readout = $("#sc-split-readout");
    var sizes = {};
    function show() { readout.textContent = "left " + sizes.left + "px \u00b7 right " + sizes.right + "px \u00b7 top " + sizes.top + "px"; }
    function make(id, target, key, o) {
      var sp = ui.splitter($(id), {
        target: $(target), axis: o.axis, edge: o.edge, min: o.min, max: o.max, initial: o.initial, name: o.name,
        storageKey: "talos.showcase.split." + key, onResize: function (v) { sizes[key] = v; show(); }
      });
      sizes[key] = sp.size;
      return sp;
    }
    make("#sc-splitter-a", "#sc-split-left", "left", { axis: "x", edge: "start", min: ui.cssPx("--rail-min-w"), max: ui.cssPx("--rail-max-w"), initial: ui.cssPx("--rail-left-w"), name: "Projects panel" });
    make("#sc-splitter-b", "#sc-split-right", "right", { axis: "x", edge: "end", min: ui.cssPx("--rail-min-w"), max: ui.cssPx("--rail-max-w"), initial: ui.cssPx("--rail-min-w"), name: "Right rail" });
    make("#sc-splitter-c", "#sc-split-top", "top", { axis: "y", edge: "start", min: 64, max: 240, initial: 140, name: "Event bus panel" });
    show();
  })();

  /* --- Panel in every screen state ---------------------------------------------------- */
  var retryTimer = 0;
  function renderStatePanel() {
    clearTimeout(retryTimer);
    var state = T.settings.get("state");
    var body = $("#sc-state-body");
    var count = $("#sc-state-count");
    var rows = focusedSessions;
    var html = "";
    var n = rows.length;

    function empty(o) {
      return (
        '<div class="empty' + (o.tone ? " empty--" + o.tone : "") + '">' + icon(o.icon, { size: "lg", cls: "empty__icon" }) +
        '<div class="empty__title">' + o.title + '</div><div class="empty__desc">' + o.desc + '</div><div class="empty__actions">' + o.actions + "</div></div>"
      );
    }

    if (state === "success") html = '<div class="list">' + rows.map(function (s) { return sessionRow(s); }).join("") + "</div>";
    else if (state === "first-run") {
      n = 0;
      html = empty({ icon: "project", title: "Add your first project", desc: "Talos works on local repositories. Choose a folder and Talos creates an orchestrator for it. Nothing leaves your machine.", actions: '<button type="button" class="btn btn--primary btn--sm">Add project\u2026</button>' });
    } else if (state === "empty") {
      n = 0;
      html = empty({ icon: "agent", title: "No agents in this project", desc: "Spawn an agent to start work, or open a terminal in the project folder.", actions: '<button type="button" class="btn btn--primary btn--sm">Spawn agent</button><button type="button" class="btn btn--sm">New terminal</button>' });
    } else if (state === "loading") {
      html = '<div class="list" aria-hidden="true">' + [44, 58, 36, 50, 40].map(function (w) {
        return '<div class="skeleton-row"><span class="skeleton skeleton--circle" style="--w:var(--status-size)"></span><span class="skeleton" style="--w:' + w + '%"></span><span class="grow"></span><span class="skeleton" style="--w:12%"></span></div>';
      }).join("") + '</div><span class="sr-only">Loading sessions</span>';
    } else if (state === "partial") {
      html = '<div class="list">' + rows.slice(0, 3).map(function (s) { return sessionRow(s); }).join("") +
        '<div class="list__item" role="status"><span class="spinner spinner--sm" aria-hidden="true"></span><span class="list__text"><span class="list__sub">Connecting to 2 more sessions\u2026</span></span></div></div>';
    } else if (state === "error") {
      n = 0;
      html = empty({ tone: "danger", icon: "error", title: "Sessions could not be loaded", desc: "The Talos core did not respond. Running agents are not affected.", actions: '<button type="button" class="btn btn--sm" data-retry>' + icon("refresh", { size: "sm" }) + "Retry</button>" });
    } else if (state === "offline") {
      html = '<div class="banner banner--warning" role="status">' + icon("wifi-off") + '<span class="banner__text"><span class="banner__title">Offline.</span> Networked agents are paused. Local agents and terminals keep working.</span></div><div class="list">' +
        rows.map(function (s) {
          var networked = s.driver === "claude-code" || s.driver === "codex-cli";
          return networked ? sessionRow(s, { status: "error", sub: "Waiting for network", noLive: true }) : sessionRow(s);
        }).join("") + "</div>";
    } else if (state === "denied") {
      n = 0;
      html = empty({ tone: "warning", icon: "lock", title: "Talos cannot read this folder", desc: "macOS has not given Talos access to ~/Developer/helios-web. Nothing is read until you allow it.", actions: '<button type="button" class="btn btn--primary btn--sm">Grant access\u2026</button><button type="button" class="btn btn--sm">Choose another folder</button>' });
    }

    body.innerHTML = html;
    count.textContent = String(n);
    count.hidden = n === 0;
    $("#sc-state-cap").textContent = 'data-screen-state="' + state + '"';
    if (i18n.isPseudo()) i18n.walkStatic(body, true);

    var retry = $("[data-retry]", body);
    if (retry) retry.addEventListener("click", function () { retryWithBackoff(1); });
  }

  /* Simulated retry with exponential backoff: 1s, 2s, then success. */
  function retryWithBackoff(attempt) {
    var body = $("#sc-state-body");
    body.innerHTML = '<div class="empty" role="status"><span class="spinner" aria-hidden="true"></span><div class="empty__title">Trying again\u2026</div><div class="empty__desc">Attempt ' + attempt + " of 3.</div></div>";
    retryTimer = setTimeout(function () {
      if (attempt >= 3) {
        T.settings.set("state", "success");
        ui.toast({ variant: "success", title: "Sessions loaded", description: "Connected on attempt 3." });
        return;
      }
      var wait = Math.pow(2, attempt - 1);
      body.innerHTML = '<div class="empty empty--danger" role="status">' + icon("error", { size: "lg", cls: "empty__icon" }) + '<div class="empty__title">Still no response</div><div class="empty__desc">Trying again in ' + wait + (wait === 1 ? " second" : " seconds") + " (attempt " + (attempt + 1) + " of 3).</div></div>";
      retryTimer = setTimeout(function () { retryWithBackoff(attempt + 1); }, wait * 1000);
    }, 700);
  }

  /* --- Graph nodes ------------------------------------------------------------------- */
  (function nodes() {
    var defs = [
      { name: "design agent", st: "idle", meta: ["Design", "Claude Code"], cap: "default \u00b7 function, driver" },
      { name: "design agent", st: "idle", meta: ["Design", "Claude Code"], cls: "is-hover", cap: "hover" },
      { name: "design agent", st: "idle", meta: ["Design", "Claude Code"], cls: "is-focus", cap: "focus" },
      { name: "test agent", st: "running", live: true, meta: ["Testing", "Codex CLI"], cls: "is-selected", pressed: true, cap: "selected (pane open) \u00b7 running \u00b7 live" },
      { name: "refactor agent", st: "waiting", meta: ["Refactor", "Claude Code"], cls: "is-pane-focused", tag: 2, cap: "pane 2 has focus \u00b7 needs approval" },
      { name: "subagent", st: "running", live: true, meta: ["Refactor", "rig local"], tag: 3, cap: "pane open, not focused" },
      { name: "review agent", st: "error", meta: ["Auditor", "Codex CLI"], cap: "error" },
      { name: "migration agent", st: "starting", meta: ["Executor", "Claude Code"], cap: "starting" },
      { name: "refactor agent", st: "waiting", meta: ["Refactor", "Claude Code"], cls: "node--lead is-selected", pressed: true, cap: "its activity is shown (Show Activity)" },
      { name: "zsh", st: "terminal", meta: ["Ghostty", "pts/05"], cls: "node--terminal", cap: "Ghostty terminal \u00b7 no function" },
      { name: "helios-web", st: null, signals: mock.countsFor(focusedProject.id), meta: [T.t("app.graph.focus"), "feat/pane-strip"], cls: "node--project node--focus", cap: "project \u00b7 in focus \u00b7 240" },
      { name: "kiln-infra", st: null, row: mock.countsFor("p3"), meta: [], cls: "node--project node--passive", cap: "project \u00b7 passive: work in the background \u00b7 176" },
      { name: "atlas-api", st: null, meta: [], small: true, cls: "node--project node--inactive", cap: "project \u00b7 inactive: nothing running \u00b7 120" }
    ];
    setHtml("#sc-nodes", defs.map(function (d, i) {
      return (
        '<div class="sc-item"><button type="button" class="node ' + (d.cls || "") + '"' + (d.pressed ? ' aria-pressed="true"' : "") + (i ? ' tabindex="-1"' : "") + ">" +
        (d.tag ? '<span class="badge badge--solid badge--count node__tag" data-no-l10n><span class="sr-only">Pane </span>' + d.tag + "</span>" : "") +
        '<span class="node__head">' + (d.st ? status(d.st, T.t("status." + d.st)) : icon("project", d.small ? { size: "sm" } : undefined)) + '<span class="node__name" data-no-l10n>' + esc(d.name) + "</span>" +
        (d.live ? '<span class="live" role="img" aria-label="' + esc(T.t("status.live")) + '"></span>' : "") + (d.signals ? signalsSmall(d.signals) : "") + "</span>" +
        (d.meta.length ? '<span class="node__meta" data-no-l10n>' + d.meta.map(function (m) { return "<span>" + esc(m) + "</span>"; }).join("") + "</span>" : "") +
        (d.row ? '<span class="node__row">' + signalsSmall(d.row) + "</span>" : "") +
        '</button><span class="sc-cap">' + esc(d.cap) + "</span></div>"
      );
    }).join(""));
  })();

  /* --- Terminal surface -------------------------------------------------------------- */
  /* Sample output only. In the app this is a libghostty surface and every
     character comes from the CLI in the PTY, so nothing in here is a Talos
     control: no buttons, no links. Talos mirrors a waiting permission prompt
     as an approval in Panel 4; answering either one answers both. */
  (function terminal() {
    var L = function (html) { return '<span class="term__line">' + html + "</span>"; };
    setHtml("#sc-term",
      L('<span class="t-bold">Claude Code</span> <span class="t-dim">\u00b7 ~/Developer/helios-web/wt/pane-strip</span>') +
      L("") +
      L('<span class="t-magenta">\u276f</span> extract the splitter logic into its own module') +
      L("") +
      L('<span class="t-green">\u23fa</span> <span class="t-bold">Read</span>(src/panes/strip.ts)') +
      L('  <span class="t-dim">\u23bf 214 lines</span>') +
      L('<span class="t-green">\u23fa</span> <span class="t-bold">Edit</span>(src/panes/splitter.ts)') +
      L('  <span class="t-dim">\u23bf 2 additions, 1 removal</span>') +
      '<span class="term__diff-del"><span class="t-dim">   12 </span><span class="t-red">- const w = el.offsetWidth</span></span>' +
      '<span class="term__diff-add"><span class="t-dim">   12 </span><span class="t-green">+ const w = clampWidth(el.offsetWidth)</span></span>' +
      '<span class="term__diff-add"><span class="t-dim">   13 </span><span class="t-green">+ announceResize(w)</span></span>' +
      L('<span class="t-green">\u23fa</span> <span class="t-bold">Task</span>(lint subagent)') +
      L("") +
      L('<span class="t-yellow t-bold">Bash command</span>') +
      L("  git push origin feat/pane-strip") +
      L('<span class="t-dim">Do you want to proceed?</span>') +
      L('<span class="t-blue">\u276f 1. Yes</span>') +
      L("  2. No, and tell the agent what to do differently") +
      L('<span class="term__cursor"></span>')
    );
  })();

  /* --- Screen pieces (phase 3) --------------------------------------------------------- */
  /* The same markup the screens produce (js/screens/panels.js, board.js,
     graph.js), with every state forced. Actions answer with a status message
     instead of changing data: the working versions are in index.html. */

  /** Cards share one Tab stop; the focused card's buttons follow it in the
      Tab order. A local copy of Talos.screens.cards, which needs the app shell. */
  function cardGroup(container, selector, onKey) {
    function all() { return $$(selector, container); }
    function setStop(card) {
      all().forEach(function (c) {
        var on = c === card;
        c.tabIndex = on ? 0 : -1;
        $$("button", c).forEach(function (b) { b.tabIndex = on ? 0 : -1; });
      });
    }
    setStop(all()[0]);
    container.addEventListener("focusin", function (e) {
      var card = e.target.closest(selector);
      if (card) setStop(card);
    });
    container.addEventListener("keydown", function (e) {
      var card = e.target.closest(selector);
      if (!card || e.target !== card || e.altKey || e.metaKey || e.ctrlKey) return;
      if (onKey && onKey(e, card)) { e.preventDefault(); return; }
      var list = all();
      var i = list.indexOf(card);
      var back = e.key === "ArrowUp" || e.key === (ui.isRTL(container) ? "ArrowRight" : "ArrowLeft");
      var fwd = e.key === "ArrowDown" || e.key === (ui.isRTL(container) ? "ArrowLeft" : "ArrowRight");
      var next = back ? i - 1 : fwd ? i + 1 : e.key === "Home" ? 0 : e.key === "End" ? list.length - 1 : -1;
      if (next < 0 || next >= list.length) return;
      e.preventDefault();
      list[next].focus();
    });
  }
  function demoSay(text) { ui.toast({ title: text }); }

  function renderApprovals() {
    var a = mock.approvals[0];
    var s = mock.sessionById[a.agentId];
    var p = mock.projectById[a.projectId];
    var longCmd = "docker compose -f infra/compose.yml run --rm migrate sh -c 'npm ci && npm run db:migrate -- --env staging --verbose' && \\\n  kubectl rollout restart deployment/helios-web --namespace staging && \\\n  kubectl rollout status deployment/helios-web --namespace staging --timeout 180s && \\\n  curl -fsS https://staging.example.test/healthz && \\\n  git tag -a v0.9.0-rc1 -m 'release candidate' && \\\n  git push origin v0.9.0-rc1";
    var defs = [
      { cap: "default \u00b7 Tab, then A or D", cmd: a.command },
      { cap: "long command scrolls inside the card", cmd: longCmd },
      { cap: "offline \u00b7 networked agent", cmd: a.command, note: T.t("app.session.waitingNetwork"), blocked: true },
      { cap: "error \u00b7 core disconnected", cmd: a.command, blocked: true }
    ];
    setHtml("#sc-approvals", defs.map(function (d, i) {
      var dis = d.blocked ? ' aria-disabled="true"' : "";
      return (
        '<div class="sc-item"><article class="approval" data-sc-approval="' + i + '" aria-label="' + esc(T.t("app.p4.cardLabel", { agent: a.agentName, project: p.name, n: i + 1, total: defs.length })) + '" aria-describedby="sc-apc-' + i + '">' +
        '<div class="approval__head">' + status("waiting", T.t("status.waiting")) + '<span class="approval__agent truncate" data-no-l10n>' + esc(a.agentName) + "</span>" +
        '<span class="approval__meta"><span data-no-l10n>' + esc(p.name) + "</span> \u00b7 " + esc(i18n.formatRelative(new Date(a.createdAt))) + "</span></div>" +
        '<pre class="approval__cmd" id="sc-apc-' + i + '" data-no-l10n>' + esc(d.cmd) + "</pre>" +
        '<p class="approval__target" data-no-l10n>' + esc(p.cwd + "/" + s.worktree) + " \u00b7 " + esc(s.tty) + "</p>" +
        (d.note ? '<p class="approval__note">' + icon("wifi-off", { size: "sm" }) + esc(d.note) + "</p>" : "") +
        '<div class="approval__actions">' +
        '<button type="button" class="btn btn--sm btn--primary" data-sc-decide="approve"' + dis + ">" + esc(T.t("action.approve")) + "</button>" +
        '<button type="button" class="btn btn--sm" data-sc-decide="deny"' + dis + ">" + esc(T.t("action.deny")) + "</button>" +
        '<button type="button" class="btn btn--sm btn--ghost" data-sc-decide="open">' + esc(T.t("cmd.open-pane")) + "</button></div></article>" +
        '<span class="sc-cap">' + esc(d.cap) + "</span></div>"
      );
    }).join(""));
  }
  function decideDemo(card, what) {
    var blocked = card.querySelector('[data-sc-decide="approve"]').getAttribute("aria-disabled") === "true";
    if (what === "open") demoSay("Demo: in the app this opens the agent\u2019s pane.");
    else if (blocked) demoSay("Demo: decisions are paused in this state, and the card says why.");
    else demoSay(what === "approve" ? "Demo: approved. In the app the card moves to Recent." : "Demo: denied. In the app the card moves to Recent.");
  }

  function renderKcards() {
    var running = focusedSessions.filter(function (x) { return x.status === "running"; })[0] || focusedSessions[0];
    function chip(kind, text, name, plain) {
      return '<button type="button" class="kcard__agent" data-sc-card-act="agent" aria-label="' + esc(T.t("app.board.openAgent", { name: name, status: T.t("status." + kind) })) + '">' +
        status(kind) + '<span class="truncate"' + (plain ? "" : " data-no-l10n") + ">" + esc(text) + "</span></button>";
    }
    var defs = [
      { cap: "Future Plans \u00b7 Dispatch", tag: "Future Plan", title: "Offline queue for router commands", col: "future", dispatch: true },
      { cap: "Building \u00b7 linked agent running", tag: "Infra", title: "Reduce cold start below 400 ms", desc: "Measure first paint and defer the board until it is opened.", col: "in_progress", chip: chip("running", running.name, running.name) },
      { cap: "title cut at 2 lines \u00b7 description at 3", tag: "Test", title: "Announce pane resizes to assistive technology without repeating every intermediate size while the splitter is being dragged", desc: "Throttle the live region to one message when the drag ends. Keep the column and row count in the pane header up to date during the drag. Check with VoiceOver, Narrator and Orca before release, in all three themes.", col: "review", chip: chip("waiting", running.name, running.name) },
      { cap: "partial \u00b7 agent still connecting", tag: "Security", title: "Mask secrets in the event bus", col: "in_progress", chip: chip("starting", T.t("app.board.connecting"), running.name, true) },
      { cap: "error \u00b7 read-only", tag: "Future Plan", title: "Per-project board columns", col: "future", dispatch: true, ro: true },
      { cap: "dragging", tag: "Feature", title: "Write the keyboard reference", col: "done", cls: " is-dragging" }
    ];
    setHtml("#sc-kcards", defs.map(function (d, i) {
      return (
        '<div class="sc-item"><article class="kcard' + (d.cls || "") + '" data-sc-card="' + i + '" aria-labelledby="sc-kc-' + i + '" aria-describedby="sc-kd-' + i + '">' +
        '<span class="kcard__top"><span class="badge" data-no-l10n>' + esc(d.tag) + "</span>" +
        '<button type="button" class="btn btn--ghost btn--icon btn--sm kcard__more" data-sc-card-act="more" aria-label="' + esc(T.t("app.board.more", { title: d.title })) + '">' + icon("more", { size: "sm" }) + "</button></span>" +
        '<h4 class="kcard__title" id="sc-kc-' + i + '" data-no-l10n>' + esc(d.title) + "</h4>" +
        (d.desc ? '<p class="kcard__desc" data-no-l10n>' + esc(d.desc) + "</p>" : "") +
        '<span class="sr-only" id="sc-kd-' + i + '">' + esc(T.t("app.board.cardPos", { column: T.t("app.board.col." + d.col), n: 1, total: 1 })) + "</span>" +
        (d.chip || d.dispatch
          ? '<span class="kcard__foot">' + (d.chip || "") + '<span class="grow"></span>' +
            (d.dispatch ? '<button type="button" class="btn btn--sm" data-sc-card-act="dispatch"' + (d.ro ? ' aria-disabled="true"' : "") + ">" + esc(T.t("app.board.dispatch")) + "</button>" : "") + "</span>"
          : "") +
        '</article><span class="sc-cap">' + esc(d.cap) + "</span></div>"
      );
    }).join("") +
      '<div class="sc-item"><div class="skeleton kcard--skeleton" role="status" aria-label="' + esc(T.t("app.loading.board")) + '"></div><span class="sc-cap">loading \u00b7 skeleton</span></div>' +
      '<div class="sc-item"><div class="kcol__hint">' + esc(T.t("app.board.colEmpty")) + '</div><span class="sc-cap">empty column \u00b7 drop target</span></div>'
    );
  }

  var scopeDemo = [
    { id: "a", scope: "all", counts: mock.countsFor(null), cap: "live \u00b7 all projects" },
    { id: "b", scope: "project", counts: mock.countsFor(focusedProject.id), cap: "live \u00b7 one project" },
    { id: "c", scope: "project", counts: { approvals: 0, running: 0, done: 0 }, cap: "nothing to report \u00b7 zeros are grey" }
  ];
  function renderScopes() {
    function count(kind, glyph, n, key) {
      return '<button type="button" class="scope__count scope__count--' + kind + (n ? "" : " is-zero") + '" data-sc-scope-act="' + kind + '" aria-label="' + esc(T.t(key + ".full", { count: n })) + '">' +
        '<span class="scope__num" data-no-l10n>' + status(glyph) + esc(i18n.formatNumber(n)) + '</span><span class="scope__label">' + esc(T.t(key)) + "</span></button>";
    }
    setHtml("#sc-scopes", scopeDemo.map(function (d) {
      var c = d.counts;
      return (
        '<div class="sc-item"><section class="scope" aria-label="' + esc(T.t("app.scope.label")) + '">' +
        '<div class="segmented" role="radiogroup" aria-label="' + esc(T.t("menu.scope")) + '" data-ui="segmented" data-sc-scope="' + d.id + '">' +
        ["all", "workspace", "project"].map(function (v) {
          return '<button type="button" class="segmented__option" role="radio" aria-checked="' + (v === d.scope ? "true" : "false") + '" data-value="' + v + '">' + esc(T.t("menu.scope." + v)) + "</button>";
        }).join("") + "</div>" +
        '<div class="scope__counts" role="toolbar" aria-label="' + esc(T.t("app.scope.counts", { scope: T.t("menu.scope." + d.scope) })) + '">' +
        count("attention", "waiting", c.approvals, "app.scope.approvals") + count("running", "running", c.running, "app.scope.running") + count("done", "done", c.done, "app.scope.done") +
        '</div></section><span class="sc-cap">' + esc(d.cap) + "</span></div>"
      );
    }).join(""));
    ui.init($("#sc-scopes"));
  }

  var eventDemo = {};
  function renderEvents() {
    var own = mock.events.filter(function (e) { return e.projectId === focusedProject.id; }).slice(0, 8);
    var long = { id: "sc-long", projectId: focusedProject.id, agentId: own[0] && own[0].agentId, timestamp: own[0] ? own[0].timestamp : Date.now(), message: "Edited src/panes/splitter.ts, src/panes/strip.ts and 14 other files; ran the unit tests (212 passed, 0 failed) and is now waiting for approval to push the branch" };
    var mixed = [long].concat(mock.events.slice(0, 7));
    function draw(listId, rowsId, rows, all) {
      var st = eventDemo[listId] || (eventDemo[listId] = { active: 0 });
      st.n = rows.length;
      var spacer = $("#" + rowsId);
      spacer.style.setProperty("--n", rows.length);
      spacer.innerHTML = rows.map(function (e, i) {
        var p = mock.projectById[e.projectId];
        var agent = e.agentId && mock.sessionById[e.agentId] ? mock.sessionById[e.agentId].name : e.agentName || "";
        var who = (all ? p.name + (agent ? " \u00b7 " : "") : "") + agent;
        return '<div class="event" role="option" id="' + listId + "-" + i + '" aria-selected="' + (i === st.active ? "true" : "false") + '" aria-posinset="' + (i + 1) + '" aria-setsize="' + rows.length + '" style="--i:' + i + '">' +
          '<span class="event__time" data-no-l10n>' + esc(i18n.formatTime(new Date(e.timestamp))) + "</span>" +
          '<span class="event__text"><span class="event__who truncate" data-no-l10n>' + esc(who) + "</span>" +
          '<span class="event__msg" data-no-l10n title="' + esc(e.message) + '">' + esc(e.message) + "</span></span></div>";
      }).join("");
      $("#" + listId).setAttribute("aria-activedescendant", listId + "-" + st.active);
    }
    draw("sc-events", "sc-events-rows", own, false);
    draw("sc-events-all", "sc-events-all-rows", mixed, true);
  }
  function eventKeys(list) {
    list.addEventListener("keydown", function (e) {
      var st = eventDemo[list.id];
      var page = 4;
      var next = e.key === "ArrowDown" ? st.active + 1 : e.key === "ArrowUp" ? st.active - 1 : e.key === "PageDown" ? st.active + page : e.key === "PageUp" ? st.active - page : e.key === "Home" ? 0 : e.key === "End" ? st.n - 1 : null;
      if (e.key === "Enter") { e.preventDefault(); demoSay(list.id === "sc-actions" ? "Demo: in the app Enter shows this moment in the agent's pane." : "Demo: in the app Enter opens the pane of the agent that reported this event."); return; }
      if (next === null) return;
      e.preventDefault();
      setActive(list, Math.max(0, Math.min(st.n - 1, next)));
    });
    list.addEventListener("click", function (e) {
      var row = e.target.closest(".event");
      if (row) setActive(list, $$(".event", list).indexOf(row));
    });
  }
  function setActive(list, i) {
    var st = eventDemo[list.id];
    st.active = i;
    $$(".event", list).forEach(function (r, k) { r.setAttribute("aria-selected", k === i ? "true" : "false"); });
    list.setAttribute("aria-activedescendant", list.id + "-" + i);
    var row = $("#" + list.id + "-" + i);
    if (row && row.scrollIntoView) row.scrollIntoView({ block: "nearest" });
  }

  /* Graph tree as an outline, and the activity rows of one agent. Same classes
     as the app (screens.css); the full tree, whose edges are drawn from
     measurements, is in index.html. */
  function renderTree() {
    function node(o) {
      return '<span class="gnode' + (o.term ? " gnode--loose" : " gnode--agent") + (o.live ? " is-live" : "") + (o.end ? " gnode--end" : "") + '" role="none">' +
        '<button type="button" class="node' + (o.term ? " node--terminal" : "") + (o.cls ? " " + o.cls : "") + '" role="treeitem" tabindex="' + (o.first ? 0 : -1) + '" aria-level="' + o.level + '" aria-posinset="' + o.pos + '" aria-setsize="' + o.size + '" aria-selected="' + (o.tag ? "true" : "false") + '"' +
        ' aria-label="' + esc(o.label) + '">' +
        (o.tag ? '<span class="badge badge--solid badge--count node__tag" data-no-l10n>' + o.tag + "</span>" : "") +
        '<span class="node__head">' + status(o.st) + '<span class="node__name" data-no-l10n>' + esc(o.name) + "</span>" + (o.live ? '<span class="live"></span>' : "") + "</span>" +
        '<span class="node__meta" data-no-l10n>' + o.meta.map(function (m) { return "<span>" + esc(m) + "</span>"; }).join("") + "</span></button>" +
        (o.term ? "" : '<button type="button" class="btn btn--ghost btn--icon btn--sm gnode__action" tabindex="-1" aria-hidden="true" aria-label="' + esc(T.t("app.graph.activity.of", { name: o.name })) + '" data-sc-activity>' + icon("activity", { size: "sm" }) + "</button>") + "</span>";
    }
    function branch(o, kids) { return '<div class="branch" role="none">' + node(o) + (kids ? '<div class="branch__kids" role="group">' + kids + "</div>" : "") + "</div>"; }
    setHtml("#sc-gtree",
      '<div class="graph__spine"><div class="gtree" role="tree" aria-label="' + esc(T.t("app.graph.nodes", { project: focusedProject.name })) + '">' +
      branch({ name: "design agent", st: "idle", meta: ["Design", "Claude Code"], level: 1, pos: 1, size: 4, first: true, label: "design agent, Design, Idle, Claude Code" }) +
      branch({ name: "test agent", st: "running", live: true, meta: ["Testing", "Codex CLI"], level: 1, pos: 2, size: 4, label: "test agent, Testing, Running, Codex CLI, streaming output" }) +
      branch({ name: "refactor agent", st: "waiting", meta: ["Refactor", "Claude Code"], level: 1, pos: 3, size: 4, end: true, tag: 1, cls: "is-pane-focused", label: "refactor agent, Refactor, Waiting for approval, Claude Code, open in pane 1" },
        branch({ name: "subagent", st: "running", live: true, meta: ["Refactor", "rig local"], level: 2, pos: 1, size: 1, end: true, label: "subagent, Refactor, Running, rig local, streaming output, sub-agent of refactor agent" })) +
      branch({ name: "zsh", st: "terminal", term: true, meta: ["Ghostty", "pts/05"], level: 1, pos: 4, size: 4, label: "zsh, terminal, Ghostty" }) +
      '</div></div><div class="graph__foot"><button type="button" class="node node--project node--focus" aria-current="true"><span class="node__head">' + icon("project") + '<span class="node__name" data-no-l10n>' + esc(focusedProject.name) + "</span>" + signalsSmall(mock.countsFor(focusedProject.id)) + "</span>" +
      '<span class="node__meta"><span>' + esc(T.t("app.graph.focus")) + '</span><span data-no-l10n>' + esc(focusedProject.branch) + "</span></span></button></div>");

    var rows = (mock.actions.s3 || []).slice(0, 6);
    var failed = { id: "sc-fail", at: rows[1] ? rows[1].at : Date.now(), kind: "command", detail: "npm run build", result: "error" };
    rows.splice(2, 0, failed);
    $("#sc-actions-rows").style.setProperty("--n", rows.length);
    setHtml("#sc-actions-rows", rows.map(function (a, i) {
      var kind = T.t("app.activity.kind." + a.kind);
      var time = i18n.formatTime(new Date(a.at));
      return '<div class="event event--action" role="option" id="sc-actions-' + i + '" aria-selected="' + (i === 0 ? "true" : "false") + '" aria-posinset="' + (i + 1) + '" aria-setsize="' + rows.length + '" style="--i:' + i + '"' +
        ' aria-label="' + esc(kind + ": " + a.detail + ". " + T.t("status." + a.result) + ". " + time) + '">' + status(a.result) +
        '<span class="event__text"><span class="event__who"><span class="truncate grow">' + esc(kind) + '</span><span class="event__when" data-no-l10n>' + esc(time) + "</span></span>" +
        '<span class="event__msg" data-no-l10n title="' + esc(a.detail) + '">' + esc(a.detail) + "</span></span></div>";
    }).join(""));
    eventDemo["sc-actions"] = { active: 0, n: rows.length };
    $("#sc-actions").setAttribute("aria-activedescendant", "sc-actions-0");
  }

  function renderScreenPieces() { renderApprovals(); renderKcards(); renderScopes(); renderEvents(); renderTree(); regroup(); }
  var grouped = false;
  function regroup() {
    /* innerHTML replaced the cards: give the first of each group the Tab stop again. */
    [["#sc-approvals", ".approval"], ["#sc-kcards", ".kcard"]].forEach(function (g) {
      $$(g[1], $(g[0])).forEach(function (c, i) {
        c.tabIndex = i ? -1 : 0;
        $$("button", c).forEach(function (b) { b.tabIndex = i ? -1 : 0; });
      });
    });
    if (grouped) return;
    grouped = true;
    cardGroup($("#sc-approvals"), ".approval", function (e, card) {
      var k = e.key.toLowerCase();
      if (k !== "a" && k !== "d") return false;
      decideDemo(card, k === "a" ? "approve" : "deny");
      return true;
    });
    cardGroup($("#sc-kcards"), ".kcard", function (e) {
      if (e.key !== "Enter") return false;
      demoSay("Demo: in the app Enter opens the card for editing.");
      return true;
    });
    $("#sc-approvals").addEventListener("click", function (e) {
      var b = e.target.closest("[data-sc-decide]");
      if (b) decideDemo(b.closest(".approval"), b.getAttribute("data-sc-decide"));
    });
    $("#sc-kcards").addEventListener("click", function (e) {
      var b = e.target.closest("[data-sc-card-act]");
      if (!b) return;
      var act = b.getAttribute("data-sc-card-act");
      if (b.getAttribute("aria-disabled") === "true") demoSay("Demo: the board is read-only until the core reconnects.");
      else demoSay(act === "dispatch" ? "Demo: in the app Dispatch opens the Spawn Agent dialog for this card." : act === "agent" ? "Demo: in the app this opens the linked agent\u2019s pane." : "Demo: in the app this opens the card\u2019s menu (Open, Move To, Delete).");
    });
    $("#sc-scopes").addEventListener("change", function (e) {
      var group = e.target.closest("[data-sc-scope]");
      if (!group || !e.detail) return;
      var d = scopeDemo.filter(function (x) { return x.id === group.getAttribute("data-sc-scope"); })[0];
      d.scope = e.detail.value;
      if (d.id !== "c") d.counts = mock.countsFor(d.scope === "project" ? focusedProject.id : null);
      renderScopes();
      var again = $('[data-sc-scope="' + d.id + '"] [aria-checked="true"]');
      if (again) again.focus();
    });
    $("#sc-scopes").addEventListener("click", function (e) {
      var b = e.target.closest("[data-sc-scope-act]");
      if (!b) return;
      var kind = b.getAttribute("data-sc-scope-act");
      demoSay(kind === "attention" ? "Demo: in the app this moves focus to the approvals in Panel 4." : kind === "running" ? "Demo: in the app this moves focus to a running agent in Panel 2." : "Demo: in the app this opens the board.");
    });
    eventKeys($("#sc-events"));
    eventKeys($("#sc-events-all"));
    eventKeys($("#sc-actions"));
    /* Outline tree: one Tab stop. Up and Down follow what is on screen, so they
       swap when the tree grows upward. (The app moves by position in two dimensions.) */
    $("#sc-gtree").addEventListener("keydown", function (e) {
      var node = e.target.closest ? e.target.closest(".node") : null;
      if (!node || (e.key !== "ArrowUp" && e.key !== "ArrowDown" && e.key !== "Home" && e.key !== "End")) return;
      var list = $$(".node", $("#sc-gtree"));
      var up = doc.documentElement.getAttribute("data-tree") !== "down";
      /* On screen, bottom to top: project, design, test, refactor, subagent, zsh. */
      var order = [list[list.length - 1]].concat(list.slice(0, list.length - 1));
      if (!up) order.reverse();
      var i = order.indexOf(node);
      var next = e.key === "Home" ? order[up ? order.length - 1 : 0] : e.key === "End" ? order[up ? 0 : order.length - 1] : order[i + (e.key === "ArrowUp" ? 1 : -1) * (up ? 1 : -1) * 1];
      e.preventDefault();
      if (!next) return;
      list.forEach(function (n) { n.tabIndex = n === next ? 0 : -1; });
      next.focus();
    });
    $("#sc-gtree").addEventListener("click", function (e) {
      if (e.target.closest("[data-sc-activity]")) demoSay("Demo: in the app this shows what the agent did, with its pane beside the list.");
      else if (e.target.closest(".node")) demoSay("Demo: in the app this opens the pane, or focuses it when it is already open.");
    });
  }

  /* --- Page chrome: nav, environment badge, toolbar button ---------------------------- */
  (function chrome() {
    var nav = $("#sc-nav");
    var sections = $$(".sc-section");
    nav.innerHTML = sections.map(function (s) {
      var h = s.querySelector("h1, h2");
      return '<a href="#' + s.id + '">' + esc(h.textContent) + "</a>";
    }).join("");
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          $$("a", nav).forEach(function (a) {
            if (a.getAttribute("href") === "#" + en.target.id) a.setAttribute("aria-current", "true");
            else a.removeAttribute("aria-current");
          });
        });
      }, { rootMargin: "-10% 0px -80% 0px" });
      sections.forEach(function (s) { io.observe(s); });
    }

    /* The header can wrap at large text sizes; keep sticky offsets in step. */
    var header = $(".sc-header");
    function syncHeader() { root.style.setProperty("--sc-header-live", header.offsetHeight + "px"); }
    syncHeader();
    if (window.ResizeObserver) new ResizeObserver(syncHeader).observe(header);

    var toolbarBtn = $("#sc-toolbar-btn");
    toolbarBtn.addEventListener("click", function () { T.settings.toggleToolbar(); });
    doc.addEventListener("talos:test-toolbar", function (e) { toolbarBtn.setAttribute("aria-pressed", e.detail.open ? "true" : "false"); });
  })();

  function renderEnv() {
    var s = T.settings.all();
    $("#sc-env").textContent = [s.theme, s.density, s.direction, s.scale + "%", s.motion === "reduced" ? "reduced motion" : "motion", s.state].join(" \u00b7 ");
  }

  /* --- Boot and reactions --------------------------------------------------------------- */
  function renderThemed() { renderColours(); renderType(); renderMotion(); renderEnv(); }

  ui.init(doc);
  renderSignals();
  renderThemed();
  renderStatePanel();
  renderScreenPieces();

  $("#sc-table-rows").addEventListener("change", function (e) {
    table.setRows(mock.largeEvents(parseInt(e.detail.value, 10)));
    $("#sc-table-state")._talosUi.value = "ready";
  });
  $("#sc-table-state").addEventListener("change", function (e) {
    if (e.detail.value === "ready") table.setRows(mock.largeEvents(parseInt($("#sc-table-rows")._talosUi.value, 10)));
    else if (e.detail.value === "empty") table.setRows([]);
    else table.setState(e.detail.value);
  });

  doc.addEventListener("talos:settings-change", function (e) {
    renderThemed();
    if (e.detail.key === "state" || e.detail.key === "reset") renderStatePanel();
  });
  doc.addEventListener("talos:l10n-change", function () { renderSignals(); renderStatePanel(); renderScreenPieces(); });
})();
