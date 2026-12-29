#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
/* Contrast audit for fable/prototype/css/tokens.css.
   Usage: node fable/tools/contrast-check.js
   Not part of the prototype; a development aid for the Step 6 self-review. */
const fs = require("fs");
const path = require("path");

const css = fs.readFileSync(path.join(__dirname, "../prototype/css/tokens.css"), "utf8");

function block(selectorRe) {
  const m = css.match(selectorRe);
  if (!m) throw new Error("Theme block not found: " + selectorRe);
  const start = m.index + m[0].length;
  const end = css.indexOf("\n}", start);
  const vars = {};
  for (const d of css.slice(start, end).matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) vars[d[1]] = d[2].trim();
  return vars;
}

const themes = {
  light: block(/:root,\s*\[data-theme="light"\]\s*\{/),
  dark: block(/\n\[data-theme="dark"\]\s*\{/),
  "high-contrast": block(/\n\[data-theme="high-contrast"\]\s*\{/),
};
const aliases = block(/:root,\s*\[data-theme\]\s*\{/);

function resolve(theme, name) {
  let v = themes[theme][name] ?? aliases[name];
  let guard = 0;
  while (v && v.startsWith("var(") && guard++ < 8) {
    const ref = v.slice(4, -1).trim();
    v = themes[theme][ref] ?? aliases[ref];
  }
  if (!v || !/^#[0-9a-f]{6}$/i.test(v)) throw new Error(`Cannot resolve ${name} in ${theme}: ${v}`);
  return v;
}

function lum(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const surfaces = ["canvas", "panel", "raised", "sunken", "hover", "active", "selected", "overlay"].map((s) => `--color-surface-${s}`);
const pairs = [];
const add = (fg, bg, min, note) => pairs.push({ fg, bg, min, note });

// Text on every surface it can sit on.
for (const s of surfaces) {
  add("--color-text-primary", s, 4.5, "text");
  add("--color-text-secondary", s, 4.5, "text");
  add("--color-text-tertiary", s, 4.5, "text");
}
// Coloured text on resting surfaces and on its own tint.
for (const role of ["accent", "danger", "warning", "success"]) {
  for (const s of ["canvas", "panel", "raised", "sunken", "overlay", "hover", "selected"]) add(`--color-${role}-text`, `--color-surface-${s}`, 4.5, "text");
  add(`--color-${role}-text`, `--color-${role}-subtle`, 4.5, "text on tint");
  add(`--color-on-${role}`, `--color-${role}`, 4.5, "text on solid");
  // Solid fills used as glyphs and indicators.
  for (const s of ["canvas", "panel", "raised", "sunken", "overlay", "hover", "selected"]) add(`--color-${role}`, `--color-surface-${s}`, 3, "graphic");
}
add("--color-on-accent", "--color-accent-hover", 4.5, "text on solid");
add("--color-on-accent", "--color-accent-active", 4.5, "text on solid");
add("--color-on-danger", "--color-danger-hover", 4.5, "text on solid");
add("--color-on-danger", "--color-danger-active", 4.5, "text on solid");
add("--color-on-action", "--color-action", 4.5, "text on solid");
add("--color-on-action", "--color-action-hover", 4.5, "text on solid");
add("--color-on-action", "--color-action-active", 4.5, "text on solid");
add("--color-text-inverse", "--color-surface-inverse", 4.5, "tooltip text");
add("--color-text-primary", "--color-accent-subtle", 4.5, "text on tint");
add("--color-text-primary", "--color-danger-subtle", 4.5, "text on tint");
add("--color-text-primary", "--color-warning-subtle", 4.5, "text on tint");
add("--color-text-primary", "--color-success-subtle", 4.5, "text on tint");
// Non-text contrast: control boundaries, focus ring, graph edges.
for (const s of ["canvas", "panel", "raised", "sunken", "overlay"]) {
  add("--color-border-strong", `--color-surface-${s}`, 3, "control border");
  add("--color-focus", `--color-surface-${s}`, 3, "focus ring");
  add("--graph-edge", `--color-surface-${s}`, 3, "graph edge");
  add("--signal-idle", `--color-surface-${s}`, 3, "graphic");
}
add("--color-focus", "--color-surface-hover", 3, "focus ring");
add("--color-focus", "--color-surface-selected", 3, "focus ring");
// Terminal.
for (const t of ["fg", "dim", "red", "green", "yellow", "blue", "magenta", "cyan"]) {
  add(`--term-${t}`, "--term-bg", 4.5, "terminal text");
  add(`--term-${t}`, "--term-bg-raised", 4.5, "terminal text");
}
add("--term-fg", "--term-diff-add-bg", 4.5, "terminal diff");
add("--term-fg", "--term-diff-del-bg", 4.5, "terminal diff");
add("--term-green", "--term-diff-add-bg", 4.5, "terminal diff");
add("--term-red", "--term-diff-del-bg", 4.5, "terminal diff");
add("--term-fg", "--term-selection", 4.5, "terminal selection");
add("--term-cursor", "--term-bg", 3, "terminal cursor");
add("--term-focus", "--term-bg", 3, "terminal focus ring");
add("--term-border", "--term-bg", 1, "terminal hairline (decorative)");

let fails = 0;
const verbose = process.argv.includes("--all");
for (const theme of Object.keys(themes)) {
  const rows = [];
  for (const p of pairs) {
    const r = ratio(resolve(theme, p.fg), resolve(theme, p.bg));
    const ok = r >= p.min;
    if (!ok) fails++;
    if (!ok || verbose) rows.push(`${ok ? "  ok " : " FAIL"} ${r.toFixed(2).padStart(5)} (min ${p.min})  ${p.fg} on ${p.bg}  [${p.note}]`);
  }
  console.log(`\n== ${theme}: ${pairs.length} pairs checked, ${rows.filter((r) => r.startsWith(" FAIL")).length} failing`);
  if (rows.length) console.log(rows.join("\n"));
}
console.log(fails ? `\n${fails} failing pair(s).` : "\nAll pairs pass.");
process.exit(fails ? 1 : 0);
