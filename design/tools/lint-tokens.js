#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
/* Flags hard-coded values in base.css, components.css, app.css and screens.css.
   Everything visual must come from tokens.css. Development aid only. */
const fs = require("fs");
const path = require("path");
const files = ["base.css", "components.css", "app.css", "screens.css"];
const ALLOW = [
  /^0(px|ms|s)?$/, /^(100|50)%$/, /^-?\d+(\.\d+)?%$/, /^1fr$/, /^0\.001ms$/, /^1ch$/, /^1em$/, /^-?\d+deg$/, /^100v[wh]$/,
];
let problems = 0;
for (const f of files) {
  const css = fs.readFileSync(path.join(__dirname, "../prototype/css", f), "utf8").replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  css.split("\n").forEach((line, i) => {
    if (!line.includes(":") || /^\s*(@media|@keyframes|\/\*)/.test(line)) return;
    const value = line.slice(line.indexOf(":") + 1).replace(/var\(--[\w-]+(,\s*[^)]*)?\)/g, "VAR");
    const hits = [];
    for (const m of value.matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|-?\d*\.?\d+(px|rem|em|ch|ms|s|vh|vw|deg|%|fr)\b/g)) {
      if (!ALLOW.some((re) => re.test(m[0]))) hits.push(m[0]);
    }
    if (/^\s*font-family\s*:/.test(line) && !/^\s*(VAR|inherit)\s*;?\s*$/.test(value)) hits.push("font-family literal");
    if (hits.length) { problems++; console.log(`${f}:${i + 1}  ${hits.join(", ")}   ${line.trim()}`); }
  });
}
console.log(problems ? `\n${problems} line(s) with hard-coded values.` : "No hard-coded values in base.css, components.css, app.css or screens.css.");
process.exit(problems ? 1 : 0);
