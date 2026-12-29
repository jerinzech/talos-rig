// SPDX-License-Identifier: Apache-2.0
/* Minimal Chrome DevTools Protocol driver for prototype QA.
   Development aid only; the prototype itself has no tooling or dependencies.
   Usage: const b = await require("./cdp").launch({ width: 1440, height: 900 }); */
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function launch({ width = 1440, height = 900, port = 9333 } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "talos-qa-"));
  const proc = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, `--window-size=${width},${height}`,
    "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--hide-scrollbars", "--force-device-scale-factor=1", "about:blank"], { stdio: "ignore" });
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    await sleep(200);
    try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"); } catch (e) { /* not up yet */ }
  }
  if (!target) { proc.kill(); throw new Error("Chrome did not start"); }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  const errors = [];
  let loadResolve = null;
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
    } else if (msg.method === "Runtime.exceptionThrown") {
      const d = msg.params.exceptionDetails;
      errors.push("exception: " + (d.exception && d.exception.description ? d.exception.description : d.text));
    } else if (msg.method === "Runtime.consoleAPICalled" && (msg.params.type === "error" || msg.params.type === "warning")) {
      errors.push(msg.params.type + ": " + msg.params.args.map((a) => a.value || a.description).join(" "));
    } else if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") {
      errors.push("log: " + msg.params.entry.text + " " + (msg.params.entry.url || ""));
    } else if (msg.method === "Page.loadEventFired" && loadResolve) { loadResolve(); loadResolve = null; }
  };
  const send = (method, params = {}) => new Promise((res, rej) => { pending.set(++id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
  await send("Page.enable"); await send("Runtime.enable"); await send("Log.enable");

  const b = {
    errors,
    send,
    sleep,
    async goto(url) { const p = new Promise((r) => (loadResolve = r)); await send("Page.navigate", { url }); await p; await sleep(250); },
    async eval(expr) {
      const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true, userGesture: true });
      if (r.exceptionDetails) throw new Error("eval failed: " + (r.exceptionDetails.exception ? r.exceptionDetails.exception.description : r.exceptionDetails.text) + "\n  in: " + expr.slice(0, 160));
      return r.result.value;
    },
    async size(w, h) { await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false }); await sleep(150); },
    async media(features) { await send("Emulation.setEmulatedMedia", { features }); await sleep(100); },
    /* key: { key, code, mods } mods bitmask: 1 alt, 2 ctrl, 4 meta, 8 shift */
    async key(key, opts = {}) {
      const mods = opts.mods || 0;
      const base = { key, code: opts.code || (key.length === 1 ? "Key" + key.toUpperCase() : key), modifiers: mods, windowsVirtualKeyCode: opts.vk || VK[key] || (key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0) };
      const text = key.length === 1 && !(mods & 6) ? key : key === "Enter" ? "\r" : undefined;
      await send("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", ...base, text });
      await send("Input.dispatchKeyEvent", { type: "keyUp", ...base });
      await sleep(opts.wait == null ? 60 : opts.wait);
    },
    async type(text) { for (const ch of text) await b.key(ch, { wait: 10 }); await sleep(60); },
    async mouse(type, x, y, opts = {}) { await send("Input.dispatchMouseEvent", { type, x, y, button: opts.button || "left", buttons: opts.buttons == null ? (type === "mouseReleased" ? 0 : 1) : opts.buttons, clickCount: opts.clickCount || 1 }); },
    async click(x, y, opts = {}) { await b.mouse("mouseMoved", x, y, { buttons: 0 }); await b.mouse("mousePressed", x, y, opts); await b.mouse("mouseReleased", x, y, opts); await sleep(80); },
    async center(selector) {
      return b.eval(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, left: r.left, top: r.top }; })()`);
    },
    async clickOn(selector, opts) { const c = await b.center(selector); if (!c) throw new Error("no element " + selector); await b.click(c.x, c.y, opts); return c; },
    async shot(file, selector, pad = 0) {
      let clip;
      if (selector) {
        const r = await b.eval(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return null; el.scrollIntoView({ block: "start" }); const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }; })()`);
        if (!r) throw new Error("no element " + selector);
        clip = { x: Math.max(0, r.x - pad), y: Math.max(0, r.y - pad), width: r.width + pad * 2, height: r.height + pad * 2, scale: 1 };
        await sleep(120);
      }
      const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: !!clip, clip });
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(r.data, "base64"));
    },
    async close() { try { ws.close(); } catch (e) {} proc.kill(); await sleep(200); try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {} }
  };
  return b;
}

const VK = { Enter: 13, Escape: 27, Tab: 9, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Home: 36, End: 35, PageUp: 33, PageDown: 34, " ": 32, Backspace: 8, "`": 192, F6: 117 };

module.exports = { launch, sleep };
