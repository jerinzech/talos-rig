// SPDX-License-Identifier: Apache-2.0
/* ==========================================================================
   Talos component behaviours
   --------------------------------------------------------------------------
   Vanilla JS, no modules (the prototype must run from file://). Everything
   hangs off window.Talos.ui and is shared by showcase.html and index.html.

   Contents
     helpers       esc, cssPx, isRTL, announce, layer host, place
     keys          Talos.keys: shortcut labels per platform ("key:<id>")
     tooltip       delegated on [data-tooltip]
     toast         ui.toast({ title, description, variant, action, duration })
     dialog        ui.openDialog(el), ui.confirm({ ... }) -> Promise<boolean>
     menu          ui.menu.open({ items, anchor | point }), ui.contextMenu(),
                   ui.menuButton(), ui.menubar()
     roving        ui.tabs(), ui.segmented(), ui.toolbar(), ui.listbox()
     tree          ui.tree()
     splitter      ui.splitter(separator, { target, axis, min, max, ... })
     virtual table ui.virtualTable({ wrap, columns, rows, ... })
     palette       ui.palette.open({ commands })
     panel         delegated on .panel__toggle
   ========================================================================== */
(function (global) {
  "use strict";

  var Talos = (global.Talos = global.Talos || {});
  var ui = (Talos.ui = {});
  var doc = document;

  function t(key, params) { return Talos.t ? Talos.t(key, params) : key; }
  function icon(name, opts) { return Talos.icon ? Talos.icon(name, opts) : ""; }

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  var ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); }

  var idCounter = 0;
  function uid(prefix) { return (prefix || "talos") + "-" + ++idCounter; }

  /* ------------------------------------------------------------------------
     Shortcuts per platform
     One table, three columns: [macOS, Windows, Linux]. Linux falls back to
     the Windows column when it has no entry of its own.

     The rule from Step 1 holds on every platform: a focused terminal keeps
     its plain keys and its Ctrl chords.
       macOS            Talos shortcuts always contain Cmd.
       Windows, Linux   Talos shortcuts are Ctrl+Shift+key or Alt-based, the
                        convention terminal apps use there. Undo, Redo and
                        Settings keep their standard Ctrl bindings; Ctrl+Z
                        reaches Talos only while focus is outside a terminal.

     Use "key:<id>" wherever a shortcut label is accepted (menus, palette,
     data-tooltip-kbd) and data-key="<id>" on static elements.
     ------------------------------------------------------------------------ */
  var KEYMAP = {
    "palette":       ["mod+k", "ctrl+shift+k"],
    "router":        ["mod+l", "ctrl+shift+l"],
    "new-terminal":  ["mod+t", "ctrl+shift+t"],
    "spawn-agent":   ["shift+mod+n", "ctrl+shift+n"],
    "board":         ["mod+b", "ctrl+shift+b"],
    "graph-focus":   ["shift+mod+g", "ctrl+shift+g"],
    "activity":      ["shift+mod+e", "ctrl+shift+e"],
    "next-approval": ["shift+mod+a", "ctrl+shift+a"],
    "interrupt":     ["mod+.", "ctrl+shift+."],
    "detach":        ["mod+w", "ctrl+shift+w"],
    "undo":          ["mod+z", "ctrl+z"],
    "redo":          ["shift+mod+z", "ctrl+y", "ctrl+shift+z"],
    "copy":          ["mod+c", "ctrl+shift+c"],
    "paste":         ["mod+v", "ctrl+shift+v"],
    "settings":      ["mod+,", "ctrl+,"],
    "shortcuts":     ["mod+/", "ctrl+shift+/", "ctrl+?"],
    "rail-left":     ["mod+0", "alt+0"],
    "rail-right":    ["alt+mod+0", "ctrl+alt+0"],
    "pane-n":        ["mod+1\u20139", "alt+1\u20139"],
    "project-n":     ["alt+mod+1\u20139", "ctrl+alt+1\u20139"],
    "panel-n":       ["ctrl+mod+1\u20134", "alt+shift+1\u20134"],
    "focus-next":    ["alt+mod+right", "ctrl+alt+right"],
    "focus-prev":    ["alt+mod+left", "ctrl+alt+left"],
    "minimize":      ["mod+m", ""],
    "quit":          ["mod+q", "alt+f4", "ctrl+q"],
    "open":          ["enter", "enter"],
    /* On a board card: move it. */
    "nudge-up":      ["alt+up", "alt+up"],
    "nudge-down":    ["alt+down", "alt+down"],
    "nudge-left":    ["alt+left", "alt+left"],
    "nudge-right":   ["alt+right", "alt+right"],
    "nudge":         ["alt+arrows", "alt+arrows"],
    "approve":       ["a", "a"],
    "deny":          ["d", "d"],
    "new-card":      ["n", "n"]
  };
  var MAC_ORDER = ["ctrl", "alt", "shift", "mod"];
  var MAC_GLYPH = { ctrl: "\u2303", alt: "\u2325", shift: "\u21e7", mod: "\u2318" };
  var PC_NAME = { ctrl: "Ctrl", alt: "Alt", shift: "Shift", mod: "Ctrl" };
  var KEY_GLYPH = { left: "\u2190", right: "\u2192", up: "\u2191", down: "\u2193", arrows: "\u2190\u2191\u2193\u2192", f4: "F4" };
  var KEY_CODE = { ".": "Period", ",": "Comma", "/": "Slash", "?": "Slash", "`": "Backquote", left: "ArrowLeft", right: "ArrowRight", up: "ArrowUp", down: "ArrowDown", enter: "Enter", f4: "F4" };

  function platform() { return (Talos.settings && Talos.settings.get("platform")) || "macos"; }

  var keys = (Talos.keys = {
    map: KEYMAP,
    /** Portable chord for the current platform, e.g. "ctrl+shift+k". */
    combo: function (id) {
      var at = String(id).split(":");
      var row = KEYMAP[at[0]];
      if (!row) return "";
      var p = platform();
      var chord = p === "macos" ? row[0] : p === "linux" && row[2] !== undefined ? row[2] : row[1];
      /* "pane-n:3" names one member of a range such as "mod+1\u20139". */
      return at[1] ? chord.replace(/\d\u2013\d/, at[1]) : chord;
    },
    /** Does a keydown event match a chord such as "ctrl+shift+k"? Returns the
        digit for ranges like "mod+1–9". Compares physical keys (event.code). */
    matchesCombo: function (e, chord) {
      if (!chord) return false;
      var bits = chord.split("+");
      var key = bits.pop();
      var has = function (m) { return bits.indexOf(m) >= 0; };
      if (e.ctrlKey !== has("ctrl") || e.altKey !== has("alt") || e.metaKey !== has("mod") || e.shiftKey !== (has("shift") || key === "?")) return false;
      var range = /^(\d)\u2013(\d)$/.exec(key);
      if (range) {
        var d = /^Digit(\d)$/.exec(e.code || "");
        return d && +d[1] >= +range[1] && +d[1] <= +range[2] ? +d[1] : false;
      }
      var code = KEY_CODE[key] || (/^[a-z]$/.test(key) ? "Key" + key.toUpperCase() : /^\d$/.test(key) ? "Digit" + key : key);
      return e.code === code;
    },
    matches: function (e, id) { return keys.matchesCombo(e, keys.combo(id)); },
    /** Display parts: ["⇧", "⌘", "N"] on macOS, ["Ctrl", "Shift", "N"] elsewhere. */
    parts: function (id) {
      var chord = keys.combo(id);
      if (!chord) return [];
      var mac = platform() === "macos";
      var bits = chord.split("+");
      var key = bits.pop();
      var mods = mac ? MAC_ORDER.filter(function (m) { return bits.indexOf(m) >= 0; }) : bits;
      var name = key === "enter" ? (mac ? "\u21b5" : "Enter") : KEY_GLYPH[key] || (key.length === 1 ? key.toUpperCase() : key);
      return mods.map(function (m) { return mac ? MAC_GLYPH[m] : PC_NAME[m]; }).concat([name]);
    },
    /** "key:<id>" becomes the platform label; any other string is returned as is. */
    label: function (value) {
      if (!value) return "";
      if (String(value).indexOf("key:") !== 0) return String(value);
      return keys.parts(String(value).slice(4)).join(platform() === "macos" ? "" : "+");
    },
    /** One <kbd> per key, for shortcut sheets. */
    html: function (id) {
      return keys.parts(id).map(function (p) { return '<kbd class="kbd">' + esc(p) + "</kbd>"; }).join(platform() === "macos" ? "" : " ");
    },
    /** ' data-key="id"' for labels that should follow a live platform switch. */
    attr: function (value) {
      return value && String(value).indexOf("key:") === 0 ? ' data-key="' + esc(String(value).slice(4)) + '"' : "";
    },
    hydrate: function (root) {
      (root || doc).querySelectorAll("[data-key]").forEach(function (el) {
        var id = el.getAttribute("data-key");
        if (el.hasAttribute("data-key-split")) el.innerHTML = keys.html(id);
        else el.textContent = keys.label("key:" + id);
      });
    }
  });

  doc.addEventListener("talos:settings-change", function (e) {
    var k = e.detail && e.detail.key;
    if (k === "platform" || k === "reset" || k === "system") keys.hydrate(doc);
  });

  /** Resolve a length token (px or rem) to pixels. */
  function cssPx(name, el) {
    var raw = getComputedStyle(el || doc.documentElement).getPropertyValue(name).trim();
    if (!raw) return 0;
    if (/rem$/.test(raw)) return parseFloat(raw) * parseFloat(getComputedStyle(doc.documentElement).fontSize);
    return parseFloat(raw) || 0;
  }

  function isRTL(el) { return getComputedStyle(el || doc.documentElement).direction === "rtl"; }

  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

  /** The element new overlays must live in: the top-most modal dialog (the
      rest of the page is inert while it is open) or <body>. */
  function topHost(near) {
    if (near && near.closest) {
      var own = near.closest("dialog[open]");
      if (own) return own;
    }
    var open = doc.querySelectorAll("dialog[open]");
    for (var i = open.length - 1; i >= 0; i--) {
      try { if (open[i].matches(":modal")) return open[i]; } catch (e) { /* :modal unsupported */ }
    }
    return doc.body;
  }

  function showLayer(el, host) {
    el.classList.add("layer");
    (host || topHost()).appendChild(el);
    if (typeof el.showPopover === "function") {
      el.setAttribute("popover", "manual");
      try { el.showPopover(); } catch (e) { /* falls back to z-index */ }
    }
  }

  function hideLayer(el) {
    try { if (el.matches(":popover-open")) el.hidePopover(); } catch (e) { /* not a popover */ }
    if (el.parentNode) el.parentNode.removeChild(el);
  }

  /** Position a fixed overlay against a rect, flipping and clamping to the viewport.
      placement: bottom-start | bottom-end | bottom | top | side | point */
  function place(el, rect, placement, gap) {
    var margin = cssPx("--space-2");
    gap = gap == null ? cssPx("--space-1") : gap;
    var vw = doc.documentElement.clientWidth;
    var vh = doc.documentElement.clientHeight;
    var w = el.offsetWidth;
    var h = el.offsetHeight;
    var rtl = isRTL();
    var x;
    var y;
    if (placement === "side") {
      x = rtl ? rect.left - w - gap : rect.right + gap;
      if (!rtl && x + w > vw - margin) x = rect.left - w - gap;
      if (rtl && x < margin) x = rect.right + gap;
      y = rect.top - cssPx("--space-1");
    } else if (placement === "point") {
      x = rtl ? rect.left - w : rect.left;
      y = rect.top;
      if (y + h > vh - margin) y = rect.top - h;
    } else if (placement === "top" || placement === "bottom") {
      x = rect.left + rect.width / 2 - w / 2;
      y = placement === "top" ? rect.top - h - gap : rect.bottom + gap;
      if (placement === "top" && y < margin) y = rect.bottom + gap;
      if (placement === "bottom" && y + h > vh - margin) y = rect.top - h - gap;
    } else {
      var end = placement === "bottom-end";
      x = end !== rtl ? rect.right - w : rect.left;
      y = rect.bottom + gap;
      if (y + h > vh - margin) y = Math.max(margin, rect.top - h - gap);
    }
    el.style.left = Math.round(clamp(x, margin, Math.max(margin, vw - w - margin))) + "px";
    el.style.top = Math.round(clamp(y, margin, Math.max(margin, vh - h - margin))) + "px";
  }

  /* Screen-reader announcements (polite live region). */
  var liveEl = null;
  function announce(message) {
    if (!liveEl) {
      liveEl = doc.createElement("div");
      liveEl.className = "sr-only";
      liveEl.setAttribute("aria-live", "polite");
      liveEl.setAttribute("aria-atomic", "true");
    }
    var host = topHost();
    if (liveEl.parentNode !== host) host.appendChild(liveEl);
    liveEl.textContent = "";
    setTimeout(function () { liveEl.textContent = message; }, 40);
  }

  function emit(el, name, detail) {
    el.dispatchEvent(new CustomEvent(name, { bubbles: true, detail: detail }));
  }

  ui.esc = esc;
  ui.uid = uid;
  ui.cssPx = cssPx;
  ui.isRTL = isRTL;
  ui.announce = announce;
  ui.topHost = topHost;
  ui.place = place;

  /* ------------------------------------------------------------------------
     Tooltip
     data-tooltip="text"  data-tooltip-kbd="key:palette"  data-tooltip-placement="top"
     Shows after 500ms of hover, or immediately on keyboard focus.
     ------------------------------------------------------------------------ */
  (function tooltips() {
    var tip = null;
    var current = null;
    var described = false;
    var timer = 0;
    var DELAY = 500;

    function hide() {
      clearTimeout(timer);
      if (!tip) return;
      hideLayer(tip);
      if (current && described) current.removeAttribute("aria-describedby");
      tip = null;
      current = null;
      described = false;
    }

    function show(target) {
      hide();
      var text = target.getAttribute("data-tooltip");
      if (!text || !doc.contains(target)) return;
      current = target;
      tip = doc.createElement("div");
      tip.className = "tooltip";
      tip.id = uid("tooltip");
      tip.setAttribute("role", "tooltip");
      var kbdRaw = target.getAttribute("data-tooltip-kbd");
      var kbd = keys.label(kbdRaw);
      tip.innerHTML = "<span>" + esc(text) + "</span>" + (kbd ? '<span class="tooltip__kbd" data-no-l10n' + keys.attr(kbdRaw) + '>' + esc(kbd) + "</span>" : "");
      showLayer(tip, topHost(target));
      place(tip, target.getBoundingClientRect(), target.getAttribute("data-tooltip-placement") || "bottom", cssPx("--space-1-5"));
      /* If the tooltip only repeats the accessible name, do not announce it twice. */
      if (target.getAttribute("aria-label") !== text) {
        target.setAttribute("aria-describedby", tip.id);
        described = true;
      }
      tip.addEventListener("pointerleave", function (e) {
        if (!current || !current.contains(e.relatedTarget)) hide();
      });
    }

    function owner(node) { return node && node.closest ? node.closest("[data-tooltip]") : null; }

    doc.addEventListener("pointerover", function (e) {
      var el = owner(e.target);
      if (!el || el === current) return;
      clearTimeout(timer);
      timer = setTimeout(function () { show(el); }, DELAY);
    });

    doc.addEventListener("pointerout", function (e) {
      var el = owner(e.target);
      if (!el) return;
      var to = e.relatedTarget;
      if (to && (el.contains(to) || (tip && tip.contains(to)))) return;
      clearTimeout(timer);
      if (current === el) hide();
    });

    doc.addEventListener("focusin", function (e) {
      var el = owner(e.target);
      var visible = false;
      try { visible = el && e.target.matches(":focus-visible"); } catch (err) { visible = !!el; }
      if (visible) show(el);
    });

    doc.addEventListener("focusout", function (e) { if (owner(e.target) === current) hide(); });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && tip) hide(); }, true);
    doc.addEventListener("pointerdown", hide, true);
    doc.addEventListener("scroll", hide, true);

    ui.hideTooltip = hide;
  })();

  /* ------------------------------------------------------------------------
     Toast
     Background information. Auto-dismiss: 5s, 8s when it carries an action.
     Errors and loading toasts stay until dismissed or updated. Timers pause
     on hover and focus. At most 4 are visible.
     ------------------------------------------------------------------------ */
  var toastRegion = null;
  var TOAST_ICON = { info: "info", success: "check-circle", warning: "alert", danger: "error", neutral: "info" };
  var MAX_TOASTS = 4;

  function ensureToastRegion() {
    if (!toastRegion) {
      toastRegion = doc.createElement("div");
      toastRegion.className = "toast-region";
      toastRegion.setAttribute("role", "region");
      toastRegion.setAttribute("aria-label", t("toast.region"));
    }
    var host = topHost();
    if (toastRegion.parentNode !== host) host.appendChild(toastRegion);
    return toastRegion;
  }

  ui.toast = function (opts) {
    var region = ensureToastRegion();
    var el = doc.createElement("div");
    var timer = 0;
    var remaining = 0;
    var startedAt = 0;
    var handle = { el: el, update: update, dismiss: dismiss };

    function render(o) {
      var variant = o.variant || "neutral";
      el.className = "toast toast--" + variant;
      var lead = o.loading ? '<span class="spinner toast__icon" aria-hidden="true"></span>' : icon(TOAST_ICON[variant] || "info", { cls: "toast__icon" });
      el.innerHTML =
        lead +
        '<div class="toast__body"><div class="toast__title">' + esc(o.title) + "</div>" +
        (o.description ? '<div class="toast__desc">' + esc(o.description) + "</div>" : "") + "</div>" +
        '<div class="toast__actions">' +
        (o.action ? '<button type="button" class="btn btn--sm" data-toast-action>' + esc(o.action.label) + "</button>" : "") +
        '<button type="button" class="btn btn--ghost btn--icon btn--sm" data-toast-close aria-label="' + esc(t("toast.dismiss")) + '">' + icon("close", { size: "sm" }) + "</button></div>";
      var actionBtn = el.querySelector("[data-toast-action]");
      if (actionBtn) actionBtn.addEventListener("click", function () { dismiss(); o.action.onClick && o.action.onClick(); });
      el.querySelector("[data-toast-close]").addEventListener("click", dismiss);
      announce(o.title + (o.description ? ". " + o.description : ""));
      schedule(o);
    }

    function schedule(o) {
      clearTimeout(timer);
      var d = o.duration;
      if (d === undefined) d = o.loading || o.variant === "danger" ? 0 : o.action ? 8000 : 5000;
      remaining = d;
      if (d > 0) resume();
    }

    function resume() {
      if (remaining <= 0) return;
      startedAt = Date.now();
      clearTimeout(timer);
      timer = setTimeout(dismiss, remaining);
    }

    function pause() {
      if (!timer) return;
      clearTimeout(timer);
      timer = 0;
      remaining -= Date.now() - startedAt;
    }

    function update(o) { render(o); return handle; }

    function dismiss() {
      clearTimeout(timer);
      if (!el.parentNode) return;
      el.classList.add("is-leaving");
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, cssMs("--duration-base"));
    }

    el.addEventListener("pointerenter", pause);
    el.addEventListener("pointerleave", resume);
    el.addEventListener("focusin", pause);
    el.addEventListener("focusout", resume);

    render(opts);
    region.appendChild(el);
    while (region.children.length > MAX_TOASTS) region.removeChild(region.firstElementChild);
    return handle;
  };

  function cssMs(name) {
    var raw = getComputedStyle(doc.documentElement).getPropertyValue(name).trim();
    return /ms$/.test(raw) ? parseFloat(raw) : parseFloat(raw) * 1000 || 0;
  }

  /* ------------------------------------------------------------------------
     Dialog
     Native <dialog> + showModal(): focus is trapped, the page behind is
     inert, Esc closes. Focus returns to whatever opened it.
     ------------------------------------------------------------------------ */
  /* Button order follows the platform. macOS and GNOME put Cancel first and
     the default action last; Windows puts the default action first. The DOM
     order changes, not just the paint order, so Tab order matches. */
  function orderFooter(dlg) {
    var footer = dlg.querySelector(".dialog__footer");
    if (!footer) return;
    var btns = Array.prototype.slice.call(footer.children).filter(function (b) { return b.matches(".btn") && !b.matches(".dialog__footer-start"); });
    var main = btns.filter(function (b) { return b.matches(".btn--primary, .btn--danger"); });
    var rest = btns.filter(function (b) { return main.indexOf(b) < 0; });
    if (!main.length || !rest.length) return;
    (platform() === "windows" ? main.concat(rest) : rest.concat(main)).forEach(function (b) { footer.appendChild(b); });
  }

  ui.openDialog = function (dlg, opts) {
    opts = opts || {};
    var opener = opts.opener || doc.activeElement;
    if (!dlg.isConnected) doc.body.appendChild(dlg);
    ui.menu.closeAll(false);
    ui.hideTooltip();

    function onBackdrop(e) {
      if (e.target !== dlg || dlg.getAttribute("data-dismissable") === "false") return;
      var r = dlg.getBoundingClientRect();
      var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) dlg.close("dismiss");
    }

    function onClose() {
      dlg.removeEventListener("close", onClose);
      dlg.removeEventListener("pointerdown", onBackdrop);
      if (toastRegion && toastRegion.parentNode === dlg) doc.body.appendChild(toastRegion);
      if (liveEl && liveEl.parentNode === dlg) doc.body.appendChild(liveEl);
      var value = dlg.returnValue;
      if (opts.removeOnClose && dlg.parentNode) dlg.parentNode.removeChild(dlg);
      if (opener && opener.focus && doc.contains(opener)) opener.focus();
      doc.dispatchEvent(new CustomEvent("talos:dialog-change", { detail: { open: false } }));
      if (opts.onClose) opts.onClose(value);
    }

    dlg.addEventListener("close", onClose);
    dlg.addEventListener("pointerdown", onBackdrop);
    dlg.returnValue = "";
    orderFooter(dlg);
    dlg.showModal();
    doc.dispatchEvent(new CustomEvent("talos:dialog-change", { detail: { open: true } }));
    return dlg;
  };

  /** Confirmation dialog. Destructive confirmations focus Cancel by default. */
  ui.confirm = function (opts) {
    return new Promise(function (resolve) {
      var titleId = uid("dlg-title");
      var bodyId = uid("dlg-body");
      var dlg = doc.createElement("dialog");
      dlg.className = "dialog dialog--sm" + (opts.danger ? " dialog--danger" : "");
      dlg.setAttribute("aria-labelledby", titleId);
      dlg.setAttribute("aria-describedby", bodyId);
      dlg.innerHTML =
        '<form method="dialog" class="dialog__form">' +
        '<div class="dialog__header">' + icon(opts.danger ? "alert" : "info", { cls: "dialog__icon", size: "lg" }) +
        '<h2 class="dialog__title" id="' + titleId + '">' + esc(opts.title) + "</h2></div>" +
        '<div class="dialog__body" id="' + bodyId + '"><p>' + esc(opts.body || "") + "</p>" + (opts.detailsHtml || "") + "</div>" +
        '<div class="dialog__footer">' +
        '<button class="btn" value="cancel"' + (opts.danger ? " autofocus" : "") + ">" + esc(opts.cancelLabel || t("action.cancel")) + "</button>" +
        '<button class="btn ' + (opts.danger ? "btn--danger" : "btn--primary") + '" value="confirm"' + (opts.danger ? "" : " autofocus") + ">" + esc(opts.confirmLabel) + "</button>" +
        "</div></form>";
      ui.openDialog(dlg, { removeOnClose: true, onClose: function (value) { resolve(value === "confirm"); } });
    });
  };

  /* ------------------------------------------------------------------------
     Menu
     items: [{ label, icon, shortcut, disabled, danger, onSelect, submenu,
               type: "item" | "separator" | "heading" | "checkbox" | "radio",
               checked }]
     Keyboard: Up/Down, Home/End, type-ahead, Enter/Space, Esc, and
     Right/Left for submenus (mirrored in RTL).
     ------------------------------------------------------------------------ */
  var menuStack = [];
  var hoverTimer = 0;
  var menuOpenedAt = 0;

  function enabledItems(el) {
    return Array.prototype.slice.call(el.querySelectorAll('.menu__item:not([aria-disabled="true"])'));
  }

  function buildMenu(items, label) {
    var el = doc.createElement("div");
    el.className = "menu";
    el.setAttribute("role", "menu");
    el.tabIndex = -1;
    if (label) el.setAttribute("aria-label", label);
    var hasSlot = items.some(function (it) { return it.icon || it.type === "checkbox" || it.type === "radio"; });
    items.forEach(function (item) {
      if (item.type === "separator") {
        el.insertAdjacentHTML("beforeend", '<div class="menu__sep" role="separator"></div>');
        return;
      }
      if (item.type === "heading") {
        el.insertAdjacentHTML("beforeend", '<div class="menu__heading caps" role="presentation">' + esc(item.label) + "</div>");
        return;
      }
      var b = doc.createElement("button");
      b.type = "button";
      b.tabIndex = -1;
      b.className = "menu__item" + (item.danger ? " menu__item--danger" : "");
      var checkable = item.type === "checkbox" || item.type === "radio";
      b.setAttribute("role", item.type === "checkbox" ? "menuitemcheckbox" : item.type === "radio" ? "menuitemradio" : "menuitem");
      if (checkable) b.setAttribute("aria-checked", item.checked ? "true" : "false");
      if (item.disabled) b.setAttribute("aria-disabled", "true");
      if (item.submenu) {
        b.setAttribute("aria-haspopup", "menu");
        b.setAttribute("aria-expanded", "false");
      }
      b.innerHTML =
        (hasSlot ? '<span class="menu__slot">' + (checkable ? (item.checked ? icon("check", { size: "sm" }) : "") : item.icon ? icon(item.icon) : "") + "</span>" : "") +
        '<span class="menu__label">' + esc(item.label) + "</span>" +
        (keys.label(item.shortcut) ? '<span class="menu__shortcut" data-no-l10n' + keys.attr(item.shortcut) + '>' + esc(keys.label(item.shortcut)) + "</span>" : "") +
        (item.submenu ? icon("chevron-right", { size: "sm", cls: "menu__chevron" }) : "");
      b._item = item;
      el.appendChild(b);
    });
    return el;
  }

  function openMenu(opts, parent) {
    var el = buildMenu(opts.items, opts.label);
    var entry = { el: el, opts: opts, parent: parent || null, trigger: opts.trigger || null };
    var near = opts.anchor || opts.trigger || null;
    showLayer(el, topHost(near));
    var rect = opts.point ? { left: opts.point.x, right: opts.point.x, top: opts.point.y, bottom: opts.point.y, width: 0, height: 0 } : opts.rect || near.getBoundingClientRect();
    place(el, rect, opts.point ? "point" : opts.placement || "bottom-start");
    if (!menuStack.length) { bindGlobal(); menuOpenedAt = Date.now(); }
    menuStack.push(entry);

    el.addEventListener("keydown", function (e) { onMenuKey(e, entry); });
    el.addEventListener("click", function (e) {
      var b = e.target.closest(".menu__item");
      if (b && b.parentNode === el) activate(entry, b, false);
    });
    el.addEventListener("pointermove", function (e) {
      var b = e.target.closest(".menu__item");
      if (!b || b.parentNode !== el || b === doc.activeElement) return;
      if (b.getAttribute("aria-disabled") === "true") return;
      b.focus({ preventScroll: true });
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(function () {
        if (doc.activeElement !== b) return;
        if (b._item.submenu) openSub(entry, b, false);
        else closeChildren(entry);
      }, 140);
    });

    if (opts.focusFirst === false) el.focus({ preventScroll: true });
    else {
      var first = enabledItems(el)[0];
      (first || el).focus({ preventScroll: true });
    }
    return entry;
  }

  function closeChildren(entry) {
    var idx = menuStack.indexOf(entry);
    if (idx < 0 || idx === menuStack.length - 1) return;
    closeFrom(menuStack[idx + 1], false);
  }

  function closeFrom(entry, restoreFocus) {
    var idx = menuStack.indexOf(entry);
    if (idx < 0) return;
    clearTimeout(hoverTimer);
    var removed = menuStack.splice(idx);
    for (var i = removed.length - 1; i >= 0; i--) {
      hideLayer(removed[i].el);
      if (removed[i].trigger) removed[i].trigger.setAttribute("aria-expanded", "false");
    }
    var root = removed[0];
    if (idx === 0) {
      unbindGlobal();
      var back = root.opts.returnFocus || root.opts.anchor;
      if (restoreFocus && back && back.focus && doc.contains(back)) back.focus();
      if (root.opts.onClose) root.opts.onClose();
    } else if (restoreFocus && root.trigger) {
      root.trigger.focus({ preventScroll: true });
    }
  }

  function closeAllMenus(restoreFocus) {
    if (menuStack.length) closeFrom(menuStack[0], restoreFocus);
  }

  function openSub(entry, button, focusFirst) {
    closeChildren(entry);
    if (!button._item.submenu) return;
    button.setAttribute("aria-expanded", "true");
    openMenu({ items: button._item.submenu, rect: button.getBoundingClientRect(), placement: "side", label: button._item.label, trigger: button, focusFirst: focusFirst }, entry);
  }

  function activate(entry, button, viaKeyboard) {
    if (button.getAttribute("aria-disabled") === "true") return;
    var item = button._item;
    if (item.submenu) { openSub(entry, button, viaKeyboard); return; }
    closeAllMenus(true);
    if (item.onSelect) item.onSelect(item);
  }

  function onMenuKey(e, entry) {
    var el = entry.el;
    var items = enabledItems(el);
    var current = doc.activeElement && doc.activeElement.parentNode === el ? doc.activeElement : null;
    var i = items.indexOf(current);
    var rtl = isRTL();
    var forward = rtl ? "ArrowLeft" : "ArrowRight";
    var back = rtl ? "ArrowRight" : "ArrowLeft";
    var root = menuStack[0];
    var handled = true;

    if (e.key === "ArrowDown") { if (items.length) items[(i + 1) % items.length].focus(); }
    else if (e.key === "ArrowUp") { if (items.length) items[i <= 0 ? items.length - 1 : i - 1].focus(); }
    else if (e.key === "Home") { if (items.length) items[0].focus(); }
    else if (e.key === "End") { if (items.length) items[items.length - 1].focus(); }
    else if (e.key === "Enter" || e.key === " ") { if (current) activate(entry, current, true); }
    else if (e.key === forward) {
      if (current && current._item.submenu) openSub(entry, current, true);
      else if (root.opts.onNavigate) { var nav = root.opts.onNavigate; closeAllMenus(false); nav(1); }
    } else if (e.key === back) {
      if (entry.parent) closeFrom(entry, true);
      else if (root.opts.onNavigate) { var nav2 = root.opts.onNavigate; closeAllMenus(false); nav2(-1); }
    } else if (e.key === "Escape") {
      if (entry.parent) closeFrom(entry, true);
      else closeAllMenus(true);
    } else if (e.key === "Tab") closeAllMenus(true);
    else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      var ch = e.key.toLowerCase();
      var ordered = items.slice(i + 1).concat(items.slice(0, i + 1));
      var match = ordered.filter(function (b) { return b._item.label.toLowerCase().indexOf(ch) === 0; })[0];
      if (match) match.focus();
    } else handled = false;

    if (handled) { e.preventDefault(); e.stopPropagation(); }
  }

  function onOutsidePointer(e) {
    if (!menuStack.length) return;
    var inside = menuStack.some(function (m) { return m.el.contains(e.target); });
    var anchor = menuStack[0].opts.anchor;
    if (inside || (anchor && anchor.contains(e.target))) return;
    closeAllMenus(false);
  }

  function onOutsideScroll(e) {
    if (!menuStack.length) return;
    /* Ignore the scroll caused by focusing the trigger just before opening. */
    if (Date.now() - menuOpenedAt < 200) return;
    if (menuStack.some(function (m) { return m.el === e.target || m.el.contains(e.target); })) return;
    closeAllMenus(false);
  }

  function onWindowChange() { closeAllMenus(false); }

  function bindGlobal() {
    doc.addEventListener("pointerdown", onOutsidePointer, true);
    doc.addEventListener("scroll", onOutsideScroll, true);
    global.addEventListener("resize", onWindowChange);
    global.addEventListener("blur", onWindowChange);
  }

  function unbindGlobal() {
    doc.removeEventListener("pointerdown", onOutsidePointer, true);
    doc.removeEventListener("scroll", onOutsideScroll, true);
    global.removeEventListener("resize", onWindowChange);
    global.removeEventListener("blur", onWindowChange);
  }

  ui.menu = {
    open: function (opts) { closeAllMenus(false); return openMenu(opts, null); },
    closeAll: closeAllMenus,
    isOpen: function () { return menuStack.length > 0; },
    build: buildMenu
  };

  /** Button that opens a menu. getItems is called on each open. */
  ui.menuButton = function (button, getItems, opts) {
    opts = opts || {};
    button.setAttribute("aria-haspopup", "menu");
    button.setAttribute("aria-expanded", "false");
    function open(focusFirst) {
      button.setAttribute("aria-expanded", "true");
      ui.menu.open({
        items: getItems(), anchor: button, placement: opts.placement || "bottom-start", label: button.getAttribute("aria-label") || button.textContent.trim(),
        focusFirst: focusFirst, onClose: function () { button.setAttribute("aria-expanded", "false"); }
      });
    }
    button.addEventListener("click", function (e) {
      if (button.getAttribute("aria-expanded") === "true") closeAllMenus(true);
      else open(e.detail === 0); /* detail 0 = keyboard activation */
    });
    button.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); open(true); }
    });
  };

  /** Context menu on right-click, Ctrl-click, the Menu key, Shift+F10 or Ctrl+Return. */
  ui.contextMenu = function (target, getItems) {
    function openAt(e, viaKeyboard) {
      var items = getItems(e);
      if (!items || !items.length) return;
      e.preventDefault();
      var focused = doc.activeElement;
      if (viaKeyboard) {
        var el = focused && target.contains(focused) ? focused : target;
        ui.menu.open({ items: items, rect: el.getBoundingClientRect(), placement: "bottom-start", returnFocus: focused, focusFirst: true });
      } else {
        ui.menu.open({ items: items, point: { x: e.clientX, y: e.clientY }, returnFocus: focused, focusFirst: false });
      }
    }
    target.addEventListener("contextmenu", function (e) { openAt(e, e.button !== 2 && e.clientX === 0 && e.clientY === 0); });
    target.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.ctrlKey && !e.metaKey) openAt(e, true);
    });
  };

  /** Menu bar: role="menubar", one Tab stop, Left/Right between menus. */
  ui.menubar = function (el, menus) {
    el.setAttribute("role", "menubar");
    el.innerHTML = "";
    var openIndex = -1;
    var buttons = menus.map(function (m, i) {
      var b = doc.createElement("button");
      b.type = "button";
      b.className = "menubar__item" + (m.app ? " menubar__item--app" : "");
      b.setAttribute("role", "menuitem");
      b.setAttribute("aria-haspopup", "menu");
      b.setAttribute("aria-expanded", "false");
      b.tabIndex = i === 0 ? 0 : -1;
      b.textContent = m.label;
      el.appendChild(b);
      return b;
    });

    function focusAt(i) {
      buttons.forEach(function (b, k) { b.tabIndex = k === i ? 0 : -1; });
      buttons[i].focus();
    }

    function open(i, focusFirst) {
      closeAllMenus(false);
      openIndex = i;
      buttons[i].setAttribute("aria-expanded", "true");
      ui.menu.open({
        items: typeof menus[i].items === "function" ? menus[i].items() : menus[i].items,
        anchor: buttons[i], placement: "bottom-start", label: menus[i].label, focusFirst: focusFirst,
        onClose: function () { buttons[i].setAttribute("aria-expanded", "false"); if (openIndex === i) openIndex = -1; },
        onNavigate: function (dir) { var n = (i + dir + buttons.length) % buttons.length; focusAt(n); open(n, true); }
      });
    }

    buttons.forEach(function (b, i) {
      b.addEventListener("click", function (e) {
        if (openIndex === i) closeAllMenus(true);
        else { focusAt(i); open(i, e.detail === 0); }
      });
      b.addEventListener("pointerenter", function () { if (openIndex >= 0 && openIndex !== i) { focusAt(i); open(i, false); } });
      b.addEventListener("keydown", function (e) {
        var rtl = isRTL(el);
        var step = e.key === "ArrowRight" ? (rtl ? -1 : 1) : e.key === "ArrowLeft" ? (rtl ? 1 : -1) : 0;
        if (step) { e.preventDefault(); focusAt((i + step + buttons.length) % buttons.length); }
        else if (e.key === "Home") { e.preventDefault(); focusAt(0); }
        else if (e.key === "End") { e.preventDefault(); focusAt(buttons.length - 1); }
        else if (e.key === "ArrowDown") { e.preventDefault(); open(i, true); }
      });
    });
    return { open: open, buttons: buttons };
  };

  /* ------------------------------------------------------------------------
     Roving tabindex: one Tab stop per widget, arrow keys inside.
     ------------------------------------------------------------------------ */
  function enabled(el) {
    return !el.disabled && el.getAttribute("aria-disabled") !== "true" && el.offsetParent !== null;
  }

  function roving(container, selector, opts) {
    opts = opts || {};
    function items() { return Array.prototype.slice.call(container.querySelectorAll(selector)).filter(enabled); }
    function setStop(el) {
      container.querySelectorAll(selector).forEach(function (n) { n.tabIndex = n === el ? 0 : -1; });
    }
    var initial = container.querySelector(selector + '[aria-selected="true"],' + selector + '[aria-checked="true"]') || items()[0];
    if (initial) setStop(initial);

    container.addEventListener("keydown", function (e) {
      if (e.defaultPrevented) return; /* a nested widget already handled it */
      var list = items();
      var cur = e.target.closest(selector);
      var i = list.indexOf(cur);
      if (i < 0) return;
      var rtl = isRTL(container);
      var horizontal = opts.orientation !== "vertical";
      var vertical = opts.orientation === "vertical" || opts.orientation === "both";
      var next = -1;
      if (horizontal && e.key === "ArrowRight") next = i + (rtl ? -1 : 1);
      else if (horizontal && e.key === "ArrowLeft") next = i + (rtl ? 1 : -1);
      else if (vertical && e.key === "ArrowDown") next = i + 1;
      else if (vertical && e.key === "ArrowUp") next = i - 1;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = list.length - 1;
      else return;
      /* Inside a toolbar, running off the end hands the key to the toolbar. */
      if (opts.passAtEnds && (next < 0 || next >= list.length)) return;
      e.preventDefault();
      next = opts.wrap === false ? clamp(next, 0, list.length - 1) : (next + list.length) % list.length;
      setStop(list[next]);
      list[next].focus();
      if (opts.onMove) opts.onMove(list[next]);
    });

    container.addEventListener("focusin", function (e) {
      var cur = e.target.closest(selector);
      if (cur && container.contains(cur)) setStop(cur);
    });
    return { setStop: setStop, items: items };
  }

  /** Roving tabindex for custom groups: roving(container, selector, { orientation, wrap }). */
  ui.roving = roving;

  /** Tabs: automatic activation (focus selects). Panels via aria-controls. */
  ui.tabs = function (tablist) {
    function select(tab) {
      tablist.querySelectorAll('[role="tab"]').forEach(function (n) {
        var on = n === tab;
        n.setAttribute("aria-selected", on ? "true" : "false");
        var panel = doc.getElementById(n.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      });
      emit(tablist, "change", { value: tab.getAttribute("data-value") || tab.id });
    }
    roving(tablist, '[role="tab"]', { onMove: select });
    tablist.addEventListener("click", function (e) {
      var tab = e.target.closest('[role="tab"]');
      if (tab && enabled(tab)) select(tab);
    });
    var current = tablist.querySelector('[role="tab"][aria-selected="true"]');
    if (current) select(current);
    return { select: select };
  };

  /** Segmented control: radiogroup. Emits "change" with detail.value. */
  ui.segmented = function (group) {
    function select(option, silent) {
      group.querySelectorAll('[role="radio"]').forEach(function (n) { n.setAttribute("aria-checked", n === option ? "true" : "false"); });
      if (!silent) emit(group, "change", { value: option.getAttribute("data-value") });
    }
    var nested = !!group.closest('[role="toolbar"]');
    var rv = roving(group, '[role="radio"]', { orientation: nested ? "horizontal" : "both", wrap: !nested, passAtEnds: nested, onMove: function (el) { select(el); } });
    group.addEventListener("click", function (e) {
      var option = e.target.closest('[role="radio"]');
      if (option && enabled(option)) { rv.setStop(option); select(option); }
    });
    return {
      get value() { var c = group.querySelector('[aria-checked="true"]'); return c ? c.getAttribute("data-value") : null; },
      set value(v) {
        var option = group.querySelector('[role="radio"][data-value="' + v + '"]');
        if (option) { rv.setStop(option); select(option, true); }
      }
    };
  };

  /** Toolbar: arrow keys move between controls. */
  ui.toolbar = function (toolbar) {
    return roving(toolbar, "button, [role='radio'], input, select, a[href]", { wrap: false });
  };

  /** Listbox: arrows move focus, Enter / Space / click select. */
  ui.listbox = function (list, opts) {
    opts = opts || {};
    var sel = '[role="option"]';
    function select(option) {
      if (option.getAttribute("aria-disabled") === "true") return;
      list.querySelectorAll(sel).forEach(function (n) { n.setAttribute("aria-selected", n === option ? "true" : "false"); });
      emit(list, "change", { value: option.getAttribute("data-value") });
      if (opts.onSelect) opts.onSelect(option);
    }
    list.querySelectorAll(sel).forEach(function (n) { if (!n.hasAttribute("aria-selected")) n.setAttribute("aria-selected", "false"); });
    roving(list, sel, { orientation: "vertical", wrap: false });
    list.addEventListener("click", function (e) { var o = e.target.closest(sel); if (o) select(o); });
    list.addEventListener("keydown", function (e) {
      var o = e.target.closest(sel);
      if (o && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); select(o); }
    });
    return { select: select };
  };

  /* ------------------------------------------------------------------------
     Tree
     Up/Down move through visible items; Right expands or enters; Left
     collapses or goes to the parent; Enter activates; type-ahead.
     ------------------------------------------------------------------------ */
  ui.tree = function (tree, opts) {
    opts = opts || {};
    var sel = '[role="treeitem"]';

    function all() { return Array.prototype.slice.call(tree.querySelectorAll(sel)); }
    function visible() {
      return all().filter(function (item) {
        var p = item.parentElement.closest(sel);
        while (p) {
          if (p.getAttribute("aria-expanded") === "false") return false;
          p = p.parentElement.closest(sel);
        }
        return true;
      });
    }
    function level(item) {
      var n = 1;
      var p = item.parentElement.closest(sel);
      while (p) { n++; p = p.parentElement.closest(sel); }
      return n;
    }
    function setStop(item) { all().forEach(function (n) { n.tabIndex = n === item ? 0 : -1; }); }
    function focusItem(item) { setStop(item); item.focus(); }
    function toggle(item, force) {
      if (!item.hasAttribute("aria-expanded")) return;
      var open = force === undefined ? item.getAttribute("aria-expanded") !== "true" : force;
      item.setAttribute("aria-expanded", open ? "true" : "false");
      emit(tree, "toggle", { item: item, expanded: open });
    }
    function select(item) {
      if (item.getAttribute("aria-disabled") === "true") return;
      all().forEach(function (n) { n.setAttribute("aria-selected", n === item ? "true" : "false"); });
      emit(tree, "change", { value: item.getAttribute("data-value"), item: item });
      if (opts.onSelect) opts.onSelect(item);
    }

    function refresh() {
      all().forEach(function (item) {
        var l = level(item);
        item.style.setProperty("--level", l);
        item.setAttribute("aria-level", l);
        if (!item.hasAttribute("aria-selected")) item.setAttribute("aria-selected", "false");
      });
      setStop(tree.querySelector(sel + '[aria-selected="true"]') || all()[0]);
    }
    refresh();

    tree.addEventListener("click", function (e) {
      var item = e.target.closest(sel);
      if (!item) return;
      if (e.target.closest(".tree__twisty")) { toggle(item); setStop(item); return; }
      focusItem(item);
      select(item);
    });

    tree.addEventListener("dblclick", function (e) {
      var item = e.target.closest(sel);
      if (!item || e.target.closest(".tree__twisty")) return;
      if (item.hasAttribute("aria-expanded")) toggle(item);
      else if (opts.onActivate) opts.onActivate(item);
    });

    tree.addEventListener("keydown", function (e) {
      var item = e.target.closest(sel);
      if (!item || e.target !== item) return;
      var list = visible();
      var i = list.indexOf(item);
      var rtl = isRTL(tree);
      var expandKey = rtl ? "ArrowLeft" : "ArrowRight";
      var collapseKey = rtl ? "ArrowRight" : "ArrowLeft";
      var handled = true;
      if (e.key === "ArrowDown") { if (list[i + 1]) focusItem(list[i + 1]); }
      else if (e.key === "ArrowUp") { if (list[i - 1]) focusItem(list[i - 1]); }
      else if (e.key === "Home") focusItem(list[0]);
      else if (e.key === "End") focusItem(list[list.length - 1]);
      else if (e.key === expandKey) {
        if (item.getAttribute("aria-expanded") === "false") toggle(item, true);
        else if (item.getAttribute("aria-expanded") === "true" && list[i + 1]) focusItem(list[i + 1]);
      } else if (e.key === collapseKey) {
        if (item.getAttribute("aria-expanded") === "true") toggle(item, false);
        else { var parent = item.parentElement.closest(sel); if (parent) focusItem(parent); }
      } else if (e.key === " ") select(item);
      else if (e.key === "Enter") { select(item); if (opts.onActivate) opts.onActivate(item); }
      else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
        var ch = e.key.toLowerCase();
        var ordered = list.slice(i + 1).concat(list.slice(0, i + 1));
        var match = ordered.filter(function (n) {
          var label = n.querySelector(".tree__label");
          return label && label.textContent.trim().toLowerCase().indexOf(ch) === 0;
        })[0];
        if (match) focusItem(match);
      } else handled = false;
      if (handled) e.preventDefault();
    });

    return { refresh: refresh, select: select, toggle: toggle };
  };

  /* ------------------------------------------------------------------------
     Splitter
     role="separator", focusable. Pointer drag (captured, rAF-throttled),
     arrows resize by 16px (64px with Shift), Home/End jump to min/max,
     Enter or double-click resets. Mirrors in RTL.
       opts: target, axis "x"|"y", edge "start"|"end" (side of the splitter
       the target is on), min, max, initial, name, storageKey, onResize
     ------------------------------------------------------------------------ */
  ui.splitter = function (sep, opts) {
    var target = opts.target;
    var axis = opts.axis || "x";
    var edge = opts.edge || "start";
    var prop = axis === "x" ? "width" : "height";
    var size = opts.initial;
    var frame = 0;
    var pending = null;

    function limits() {
      var min = typeof opts.min === "function" ? opts.min() : opts.min;
      var max = typeof opts.max === "function" ? opts.max() : opts.max;
      return { min: min, max: Math.max(min, max) };
    }

    function apply(next, silent) {
      var l = limits();
      size = Math.round(clamp(next, l.min, l.max));
      target.style.flex = "0 0 " + size + "px";
      target.style[prop] = size + "px";
      sep.setAttribute("aria-valuemin", l.min);
      sep.setAttribute("aria-valuemax", l.max);
      sep.setAttribute("aria-valuenow", size);
      sep.setAttribute("aria-valuetext", t("splitter.value", { name: opts.name || "", size: size }));
      if (!silent) {
        if (opts.storageKey) { try { localStorage.setItem(opts.storageKey, String(size)); } catch (e) { /* storage unavailable */ } }
        if (opts.onResize) opts.onResize(size);
      }
    }

    /* +1 when moving right / down grows the target. */
    function direction() {
      var d = edge === "start" ? 1 : -1;
      if (axis === "x" && isRTL(sep)) d = -d;
      return d;
    }

    sep.setAttribute("role", "separator");
    sep.setAttribute("aria-orientation", axis === "x" ? "vertical" : "horizontal");
    sep.setAttribute("aria-label", t("splitter.label", { name: opts.name || "" }));
    sep.tabIndex = 0;
    if (target.id) sep.setAttribute("aria-controls", target.id);

    if (opts.storageKey) {
      try {
        var saved = parseFloat(localStorage.getItem(opts.storageKey));
        if (!isNaN(saved)) size = saved;
      } catch (e) { /* storage unavailable */ }
    }
    apply(size, true);

    sep.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 || sep.getAttribute("aria-disabled") === "true") return;
      e.preventDefault();
      var start = axis === "x" ? e.clientX : e.clientY;
      var startSize = size;
      var dir = direction();
      sep.setPointerCapture(e.pointerId);
      sep.classList.add("is-dragging");
      doc.documentElement.classList.add("is-resizing", "is-resizing--" + axis);

      function move(ev) {
        pending = startSize + ((axis === "x" ? ev.clientX : ev.clientY) - start) * dir;
        if (!frame) frame = requestAnimationFrame(function () { frame = 0; apply(pending); });
      }
      function up(ev) {
        sep.releasePointerCapture(ev.pointerId);
        sep.removeEventListener("pointermove", move);
        sep.removeEventListener("pointerup", up);
        sep.removeEventListener("pointercancel", up);
        sep.classList.remove("is-dragging");
        doc.documentElement.classList.remove("is-resizing", "is-resizing--" + axis);
      }
      sep.addEventListener("pointermove", move);
      sep.addEventListener("pointerup", up);
      sep.addEventListener("pointercancel", up);
    });

    sep.addEventListener("dblclick", function () { apply(opts.initial); });

    sep.addEventListener("keydown", function (e) {
      if (sep.getAttribute("aria-disabled") === "true") return;
      var step = e.shiftKey ? 64 : 16;
      var dir = direction();
      var l = limits();
      var plus = axis === "x" ? "ArrowRight" : "ArrowDown";
      var minus = axis === "x" ? "ArrowLeft" : "ArrowUp";
      if (e.key === plus) apply(size + step * dir);
      else if (e.key === minus) apply(size - step * dir);
      else if (e.key === "Home") apply(l.min);
      else if (e.key === "End") apply(l.max);
      else if (e.key === "Enter") apply(opts.initial);
      else return;
      e.preventDefault();
    });

    return {
      get size() { return size; },
      set: function (v, silent) { apply(v, silent); },
      reset: function () { apply(opts.initial); },
      refresh: function () { apply(size, true); }
    };
  };

  /* ------------------------------------------------------------------------
     Virtualized table
     Only the rows in view (plus overscan) exist in the DOM; spacer rows hold
     the scroll height. Native <table> semantics with aria-rowcount and
     aria-rowindex so assistive tech still knows the real size.
       opts: wrap, label, columns [{ key, label, width, cls, sortable,
             render(row), sortValue(row) }], rows, overscan, onActivate,
             onRender({ rendered, total }), onRetry, describeRow(row)
     ------------------------------------------------------------------------ */
  ui.virtualTable = function (opts) {
    var wrap = opts.wrap;
    var columns = opts.columns;
    var rows = opts.rows || [];
    var overscan = opts.overscan == null ? 8 : opts.overscan;
    var state = "ready";
    var active = -1;
    var first = -1;
    var last = -1;
    var rowH = 0;
    var headH = 0;
    var frame = 0;
    var sort = { key: null, dir: 1 };

    wrap.classList.add("table-wrap");
    wrap.tabIndex = 0;
    wrap.setAttribute("role", "region");
    wrap.setAttribute("aria-label", opts.label || "");
    wrap.innerHTML =
      '<table class="table"><colgroup>' +
      columns.map(function (c) { return '<col style="width:' + (c.width || "auto") + '">'; }).join("") +
      '</colgroup><thead><tr aria-rowindex="1">' +
      columns.map(function (c) {
        var inner = c.sortable
          ? '<button type="button" class="table__sort" data-sort="' + esc(c.key) + '"><span class="truncate">' + esc(c.label) + "</span>" + icon("arrow-up", { size: "xs" }) + "</button>"
          : esc(c.label);
        return '<th scope="col" class="' + (c.cls || "") + '"' + (c.sortable ? ' aria-sort="none"' : "") + ">" + inner + "</th>";
      }).join("") +
      "</tr></thead><tbody></tbody></table>";
    var table = wrap.querySelector("table");
    var thead = wrap.querySelector("thead");
    var tbody = wrap.querySelector("tbody");

    function measure() {
      var probe = doc.createElement("div");
      probe.style.cssText = "position:absolute;visibility:hidden;block-size:var(--row-h-table)";
      wrap.appendChild(probe);
      rowH = probe.getBoundingClientRect().height || 28;
      wrap.removeChild(probe);
      headH = thead.getBoundingClientRect().height;
    }

    function rowHtml(row, i) {
      return (
        '<tr data-index="' + i + '" aria-rowindex="' + (i + 2) + '" aria-selected="' + (i === active ? "true" : "false") + '">' +
        columns.map(function (c) { return '<td class="' + (c.cls || "") + '">' + (c.render ? c.render(row) : esc(row[c.key])) + "</td>"; }).join("") +
        "</tr>"
      );
    }

    function spacer(px) {
      return px > 0 ? '<tr class="table__spacer" aria-hidden="true"><td colspan="' + columns.length + '" style="height:' + px + 'px"></td></tr>' : "";
    }

    function update(force) {
      if (state !== "ready") return;
      var view = Math.max(0, wrap.clientHeight - headH);
      var f = Math.max(0, Math.floor(wrap.scrollTop / rowH) - overscan);
      var l = Math.min(rows.length, Math.ceil((wrap.scrollTop + view) / rowH) + overscan);
      if (!force && f === first && l === last) return;
      first = f;
      last = l;
      var html = spacer(f * rowH);
      for (var i = f; i < l; i++) html += rowHtml(rows[i], i);
      html += spacer((rows.length - l) * rowH);
      tbody.innerHTML = html;
      if (opts.onRender) opts.onRender({ rendered: l - f, total: rows.length });
    }

    function renderState() {
      table.setAttribute("aria-rowcount", state === "ready" ? rows.length + 1 : 1);
      wrap.setAttribute("aria-busy", state === "loading" ? "true" : "false");
      if (state === "ready") {
        if (!rows.length) { state = "empty"; renderState(); return; }
        first = last = -1;
        update(true);
        return;
      }
      var inner;
      if (state === "loading") {
        var widths = [72, 54, 86, 63, 78, 58, 90, 66];
        inner = widths.map(function (w, r) {
          return '<tr aria-hidden="true">' + columns.map(function (c, k) {
            return '<td><span class="skeleton" style="--w:' + ((w + k * 17 + r * 5) % 55 + 35) + '%"></span></td>';
          }).join("") + "</tr>";
        }).join("") + '<tr class="table__spacer"><td colspan="' + columns.length + '"><span class="sr-only">' + esc(t("table.loading")) + "</span></td></tr>";
      } else {
        var isError = state === "error";
        inner =
          '<tr class="table__spacer"><td colspan="' + columns.length + '"><div class="table-state"><div class="empty' + (isError ? " empty--danger" : "") + '">' +
          icon(isError ? "error" : "layers", { size: "lg", cls: "empty__icon" }) +
          '<div class="empty__title">' + esc(t(isError ? "table.error.title" : "table.empty.title")) + "</div>" +
          '<div class="empty__desc">' + esc(t(isError ? "table.error.desc" : "table.empty.desc")) + "</div>" +
          (isError ? '<div class="empty__actions"><button type="button" class="btn btn--sm" data-retry>' + icon("refresh", { size: "sm" }) + esc(t("action.retry")) + "</button></div>" : "") +
          "</div></div></td></tr>";
      }
      tbody.innerHTML = inner;
      if (opts.onRender) opts.onRender({ rendered: 0, total: 0 });
    }

    function setActive(i, viaKeyboard) {
      if (state !== "ready" || !rows.length) return;
      active = clamp(i, 0, rows.length - 1);
      if (viaKeyboard) {
        var view = wrap.clientHeight - headH;
        if (active * rowH < wrap.scrollTop) wrap.scrollTop = active * rowH;
        else if ((active + 1) * rowH > wrap.scrollTop + view) wrap.scrollTop = (active + 1) * rowH - view;
        if (opts.describeRow) announce(opts.describeRow(rows[active], active));
      }
      update(true);
    }

    function applySort() {
      if (!sort.key) return;
      var col = columns.filter(function (c) { return c.key === sort.key; })[0];
      var val = col.sortValue || function (r) { return r[col.key]; };
      rows = rows.slice().sort(function (a, b) {
        var x = val(a);
        var y = val(b);
        return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
      });
    }

    wrap.addEventListener("scroll", function () {
      if (!frame) frame = requestAnimationFrame(function () { frame = 0; update(false); });
    }, { passive: true });

    wrap.addEventListener("click", function (e) {
      var sortBtn = e.target.closest("[data-sort]");
      if (sortBtn) {
        var key = sortBtn.getAttribute("data-sort");
        sort = { key: key, dir: sort.key === key ? -sort.dir : 1 };
        thead.querySelectorAll("th[aria-sort]").forEach(function (th) { th.setAttribute("aria-sort", "none"); });
        sortBtn.closest("th").setAttribute("aria-sort", sort.dir === 1 ? "ascending" : "descending");
        announce(t(sort.dir === 1 ? "table.sortAsc" : "table.sortDesc"));
        applySort();
        active = -1;
        wrap.scrollTop = 0;
        update(true);
        return;
      }
      if (e.target.closest("[data-retry]")) { if (opts.onRetry) opts.onRetry(); return; }
      var tr = e.target.closest("tr[data-index]");
      if (tr) setActive(parseInt(tr.getAttribute("data-index"), 10), false);
    });

    wrap.addEventListener("dblclick", function (e) {
      var tr = e.target.closest("tr[data-index]");
      if (tr && opts.onActivate) opts.onActivate(rows[parseInt(tr.getAttribute("data-index"), 10)]);
    });

    wrap.addEventListener("keydown", function (e) {
      if (e.target !== wrap || state !== "ready") return;
      var page = Math.max(1, Math.floor((wrap.clientHeight - headH) / rowH) - 1);
      var next = null;
      if (e.key === "ArrowDown") next = active + 1;
      else if (e.key === "ArrowUp") next = active - 1;
      else if (e.key === "PageDown") next = active + page;
      else if (e.key === "PageUp") next = active - page;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = rows.length - 1;
      else if (e.key === "Enter" && active >= 0) { if (opts.onActivate) opts.onActivate(rows[active]); e.preventDefault(); return; }
      if (next === null) return;
      e.preventDefault();
      setActive(next, true);
    });

    if (global.ResizeObserver) new ResizeObserver(function () { update(false); }).observe(wrap);
    doc.addEventListener("talos:settings-change", function () { measure(); update(true); });
    doc.addEventListener("talos:l10n-change", function () { if (state !== "ready") renderState(); });

    measure();
    renderState();

    return {
      setRows: function (next) { rows = next || []; active = -1; state = "ready"; applySort(); wrap.scrollTop = 0; renderState(); },
      setState: function (next) { state = next; renderState(); },
      get state() { return state; },
      get rendered() { return tbody.querySelectorAll("tr[data-index]").length; },
      refresh: function () { measure(); update(true); }
    };
  };

  /* ------------------------------------------------------------------------
     Command palette
     Dialog + combobox + listbox. Focus stays in the input; the highlighted
     option is exposed through aria-activedescendant.
       commands: [{ id, title, subtitle, group, icon, shortcut, keywords, run }]
     ------------------------------------------------------------------------ */
  ui.palette = (function () {
    var dlg = null;
    var input;
    var list;
    var commands = [];
    var results = [];
    var active = 0;
    var current = {};
    var latencyTimer = 0;

    function ensure() {
      if (dlg) return;
      dlg = doc.createElement("dialog");
      dlg.className = "palette";
      dlg.innerHTML =
        '<div class="palette__search">' + icon("search") +
        '<input class="palette__input" type="text" role="combobox" aria-expanded="true" aria-controls="talos-palette-list" aria-autocomplete="list" autocomplete="off" autocapitalize="off" spellcheck="false">' +
        '<kbd class="kbd">esc</kbd></div>' +
        '<div class="palette__list" id="talos-palette-list" role="listbox"></div>' +
        '<div class="palette__footer">' +
        '<span class="palette__hint"><kbd class="kbd">\u2191</kbd><kbd class="kbd">\u2193</kbd><span data-i18n="palette.hint.navigate"></span></span>' +
        '<span class="palette__hint"><kbd class="kbd">\u21b5</kbd><span data-i18n="palette.hint.run"></span></span>' +
        '<span class="palette__hint"><kbd class="kbd">esc</kbd><span data-i18n="palette.hint.close"></span></span>' +
        '<span class="palette__hint palette__hint--end" data-count></span></div>';
      input = dlg.querySelector("input");
      list = dlg.querySelector(".palette__list");

      input.addEventListener("input", function () { search(input.value); });
      input.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
        else if (e.key === "Enter") { e.preventDefault(); run(results[active]); }
      });
      list.addEventListener("click", function (e) {
        var opt = e.target.closest(".palette__item");
        if (opt) run(results[parseInt(opt.getAttribute("data-index"), 10)]);
      });
      list.addEventListener("pointermove", function (e) {
        var opt = e.target.closest(".palette__item");
        if (!opt) return;
        var i = parseInt(opt.getAttribute("data-index"), 10);
        if (i !== active) { active = i; highlight(false); }
      });
    }

    /* Every query word must appear; earlier and word-start matches rank higher. */
    function score(cmd, words) {
      var title = cmd.title.toLowerCase();
      var hay = (cmd.title + " " + (cmd.subtitle || "") + " " + (cmd.group || "") + " " + (cmd.keywords || "")).toLowerCase();
      var total = 0;
      for (var i = 0; i < words.length; i++) {
        var w = words[i];
        var at = hay.indexOf(w);
        if (at < 0) return -1;
        var inTitle = title.indexOf(w);
        total += inTitle === 0 ? 100 : inTitle > 0 && /\W/.test(title[inTitle - 1]) ? 60 : inTitle > 0 ? 30 : 10;
      }
      return total;
    }

    function compute(query) {
      var words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
      if (!words.length) return commands.slice();
      return commands
        .map(function (c, i) { return { c: c, s: score(c, words), i: i }; })
        .filter(function (r) { return r.s >= 0; })
        .sort(function (a, b) { return b.s - a.s || a.i - b.i; })
        .map(function (r) { return r.c; });
    }

    function search(query) {
      clearTimeout(latencyTimer);
      if (current.latency) {
        list.innerHTML = '<div class="palette__state row" role="status"><span class="spinner" aria-hidden="true"></span><span>' + esc(t("palette.loading")) + "</span></div>";
        input.removeAttribute("aria-activedescendant");
        latencyTimer = setTimeout(function () { show(query); }, current.latency);
      } else show(query);
    }

    function show(query) {
      results = compute(query);
      active = 0;
      var count = dlg.querySelector("[data-count]");
      count.textContent = t("palette.results", { count: results.length });
      if (!results.length) {
        list.innerHTML =
          '<div class="palette__state" role="status"><div class="empty__title">' + esc(t("palette.empty", { query: query })) +
          '</div><div class="empty__desc">' + esc(t("palette.emptyHint")) + "</div></div>";
        input.removeAttribute("aria-activedescendant");
        announce(t("palette.results", { count: 0 }));
        return;
      }
      var html = "";
      var group = null;
      var grouped = !query.trim();
      results.forEach(function (c, i) {
        if (grouped && c.group !== group) {
          if (group !== null) html += "</div>";
          group = c.group;
          html += '<div role="group" aria-label="' + esc(group || "") + '">' + (group ? '<div class="palette__group-label caps" role="presentation">' + esc(group) + "</div>" : "");
        }
        html +=
          '<div class="palette__item" role="option" id="talos-palette-opt-' + i + '" data-index="' + i + '" aria-selected="' + (i === 0 ? "true" : "false") + '">' +
          icon(c.icon || "chevron-right") +
          '<span class="palette__title">' + esc(c.title) + "</span>" +
          (c.subtitle ? '<span class="palette__subtitle">' + esc(c.subtitle) + "</span>" : "") +
          (keys.label(c.shortcut) ? '<span class="palette__shortcut" data-no-l10n' + keys.attr(c.shortcut) + '>' + esc(keys.label(c.shortcut)) + "</span>" : "") +
          "</div>";
      });
      if (grouped && group !== null) html += "</div>";
      list.innerHTML = html;
      list.scrollTop = 0;
      input.setAttribute("aria-activedescendant", "talos-palette-opt-0");
      announce(t("palette.results", { count: results.length }));
    }

    function highlight(scroll) {
      list.querySelectorAll(".palette__item").forEach(function (el) {
        var on = parseInt(el.getAttribute("data-index"), 10) === active;
        el.setAttribute("aria-selected", on ? "true" : "false");
        if (on && scroll) el.scrollIntoView({ block: "nearest" });
      });
      input.setAttribute("aria-activedescendant", "talos-palette-opt-" + active);
    }

    function move(delta) {
      if (!results.length) return;
      active = (active + delta + results.length) % results.length;
      highlight(true);
    }

    function run(cmd) {
      if (!cmd) return;
      dlg.close("run");
      if (cmd.run) cmd.run(cmd);
    }

    function open(opts) {
      ensure();
      if (dlg.open) return;
      current = opts || {};
      commands = typeof current.commands === "function" ? current.commands() : current.commands || [];
      dlg.setAttribute("aria-label", t("palette.label"));
      input.setAttribute("aria-label", t("palette.placeholder"));
      input.placeholder = current.placeholder || t("palette.placeholder");
      input.value = current.query || "";
      if (Talos.i18n) Talos.i18n.apply(dlg);
      ui.openDialog(dlg, { onClose: function () { clearTimeout(latencyTimer); } });
      search(input.value);
      input.focus();
    }

    return {
      open: open,
      close: function () { if (dlg && dlg.open) dlg.close("dismiss"); },
      isOpen: function () { return !!(dlg && dlg.open); }
    };
  })();

  /* ------------------------------------------------------------------------
     Panel collapse (delegated)
     ------------------------------------------------------------------------ */
  ui.setPanelExpanded = function (panel, expanded) {
    var toggle = panel.querySelector(".panel__toggle");
    panel.classList.toggle("is-collapsed", !expanded);
    if (toggle) toggle.setAttribute("aria-expanded", expanded ? "true" : "false");
    emit(panel, "talos:panel-toggle", { expanded: expanded });
  };

  doc.addEventListener("click", function (e) {
    var toggle = e.target.closest(".panel__toggle");
    if (!toggle) return;
    var panel = toggle.closest(".panel");
    if (panel) ui.setPanelExpanded(panel, toggle.getAttribute("aria-expanded") === "false");
  });

  /* ------------------------------------------------------------------------
     Declarative wiring: data-ui="tabs | segmented | toolbar | tree | listbox"
     ------------------------------------------------------------------------ */
  ui.init = function (root) {
    root = root || doc;
    if (Talos.icons) Talos.icons.hydrate(root);
    keys.hydrate(root);
    if (Talos.i18n) Talos.i18n.apply(root);
    root.querySelectorAll("[data-ui]").forEach(function (el) {
      if (el._talosUi) return;
      var kind = el.getAttribute("data-ui");
      if (typeof ui[kind] === "function") el._talosUi = ui[kind](el) || true;
    });
  };
})(window);
