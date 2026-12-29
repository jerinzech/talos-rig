// SPDX-License-Identifier: Apache-2.0
/* ==========================================================================
   Talos mock data
   --------------------------------------------------------------------------
   Everything here is fake and generated deterministically (seeded), so every
   run of the prototype shows the same workspace. No network, no real paths,
   no secrets.

   Shapes follow the context package:
     Project         { id, name, repo, branch, cwd, status, workspaceId }
     Session         { id, projectId, parentId, kind, name, driver, tty,
                       worktree, status, streaming, tokensNum, ctxPct,
                       pos, slimPos, transcript, shellLog, rawPty,
                       fn, hooks }
     Workspace       { id, name }            added after the package (D-102, OQ-05)
     Action          { id, at, kind, detail, result }   one thing an agent did,
                                             as reported by its CLI's hooks
     ApprovalRequest { id, projectId, agentId, agentName, command, status, createdAt }
     KanbanTask      { id, projectId, column, tag, title, description, agentId }
     EventBusItem    { id, timestamp, projectId, agentId, message }

   Scale (performance targets): 24 projects, 60+ sessions, 600 events,
   120 tasks. largeEvents(n) builds bigger sets for virtualization tests.
   ========================================================================== */
(function (global) {
  "use strict";

  var Talos = (global.Talos = global.Talos || {});

  /* --- Seeded random ---------------------------------------------------- */
  function mulberry32(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var rand = mulberry32(20261229);
  function pick(arr) { return arr[Math.floor(rand() * arr.length)]; }
  function int(min, max) { return Math.floor(rand() * (max - min + 1)) + min; }
  function pad(n, len) { return String(n).padStart(len || 2, "0"); }

  var NOW = Date.now();

  /* --- Projects --------------------------------------------------------- */
  var PROJECT_NAMES = [
    "atlas-api", "helios-web", "kiln-infra", "ledger-core", "meridian-docs", "nimbus-cli", "orchard-mobile", "pylon-auth",
    "quarry-search", "relay-queue", "summit-billing", "tessera-ui", "umbra-proxy", "vector-store", "willow-notify", "xenon-ml",
    "yarrow-etl", "zephyr-edge", "anvil-build", "beacon-metrics", "cinder-cache", "delta-sync", "ember-flags", "fathom-logs"
  ];
  var BRANCHES = ["main", "develop", "feat/jwks-rotation", "feat/pane-strip", "fix/flaky-ci", "chore/deps", "feat/offline-queue", "release/1.4"];

  var projects = PROJECT_NAMES.map(function (name, i) {
    var status = i === 1 ? "focused" : i === 2 || i === 5 || i === 8 || i === 11 ? "bg" : "inactive";
    return {
      id: "p" + (i + 1),
      name: name,
      repo: "acme/" + name,
      branch: i === 1 ? "feat/pane-strip" : pick(BRANCHES),
      cwd: "~/Developer/" + name,
      status: status
    };
  });

  /* --- Sessions --------------------------------------------------------- */
  var DRIVERS = ["claude-code", "codex-cli", "rig-local"];
  var DRIVER_LABEL = { "claude-code": "Claude Code", "codex-cli": "Codex CLI", "rig-local": "rig local", ghostty: "Ghostty" };
  var AGENT_ROLES = ["design agent", "test agent", "refactor agent", "docs agent", "review agent", "migration agent", "perf agent", "security agent", "release agent"];
  var SUB_ROLES = ["subagent", "lint subagent", "fixture subagent", "search subagent"];

  var sessions = [];
  var ttyCounter = 1;
  function nextTty() { return "pts/" + pad(ttyCounter++, 2); }

  function addSession(s) {
    s.id = "s" + (sessions.length + 1);
    s.tty = nextTty();
    s.transcript = [];
    s.shellLog = [];
    s.rawPty = "";
    sessions.push(s);
    return s;
  }

  /* Focused project mirrors the wireframe: design, test, refactor -> subagent, plus a shell. */
  var focused = projects[1];
  addSession({ projectId: focused.id, parentId: null, kind: "harness", name: "design agent", driver: "claude-code", worktree: "wt/design-tokens", status: "idle", streaming: false, tokensNum: 18240, ctxPct: 22, pos: { x: 0.2, y: 0.38 }, slimPos: { x: 0.5, yPx: 96 } });
  var testAgent = addSession({ projectId: focused.id, parentId: null, kind: "harness", name: "test agent", driver: "codex-cli", worktree: "wt/test-harness", status: "running", streaming: true, tokensNum: 64310, ctxPct: 47, pos: { x: 0.34, y: 0.7 }, slimPos: { x: 0.5, yPx: 184 } });
  var refactor = addSession({ projectId: focused.id, parentId: null, kind: "harness", name: "refactor agent", driver: "claude-code", worktree: "wt/pane-strip", status: "waiting", streaming: false, tokensNum: 112480, ctxPct: 71, pos: { x: 0.52, y: 0.46 }, slimPos: { x: 0.5, yPx: 272 } });
  addSession({ projectId: focused.id, parentId: refactor.id, kind: "harness", name: "subagent", driver: "rig-local", worktree: "wt/pane-strip", status: "running", streaming: true, tokensNum: 9120, ctxPct: 12, pos: { x: 0.66, y: 0.78 }, slimPos: { x: 0.62, yPx: 360 } });
  addSession({ projectId: focused.id, parentId: null, kind: "ghostty", name: "zsh", driver: "ghostty", worktree: "wt/pane-strip", status: "ghostty", streaming: false, tokensNum: 0, ctxPct: 0, pos: { x: 0.8, y: 0.4 }, slimPos: { x: 0.5, yPx: 448 } });

  var STATUSES = ["running", "running", "running", "idle", "idle", "waiting", "error"];
  projects.forEach(function (p, i) {
    if (p === focused) return;
    var count = p.status === "bg" ? int(4, 7) : p.status === "inactive" && i < 12 ? int(1, 3) : int(0, 2);
    for (var k = 0; k < count; k++) {
      var st = p.status === "inactive" ? pick(["idle", "idle", "error"]) : pick(STATUSES);
      var parent = addSession({
        projectId: p.id, parentId: null, kind: "harness", name: AGENT_ROLES[(i + k) % AGENT_ROLES.length], driver: pick(DRIVERS),
        worktree: "wt/" + pick(["main", "feature", "hotfix", "spike"]) + "-" + int(1, 9), status: st, streaming: st === "running" && rand() > 0.3,
        tokensNum: int(2000, 180000), ctxPct: int(4, 92), pos: { x: 0.15 + 0.22 * k, y: 0.35 + 0.3 * (k % 2) }, slimPos: { x: 0.5, yPx: 96 + 88 * k }
      });
      if (p.status === "bg" && rand() > 0.55) {
        addSession({
          projectId: p.id, parentId: parent.id, kind: "harness", name: pick(SUB_ROLES), driver: "rig-local", worktree: parent.worktree,
          status: pick(["running", "idle"]), streaming: rand() > 0.5, tokensNum: int(500, 20000), ctxPct: int(2, 40),
          pos: { x: parent.pos.x + 0.08, y: Math.min(0.9, parent.pos.y + 0.3) }, slimPos: { x: 0.62, yPx: parent.slimPos.yPx + 44 }
        });
      }
    }
    if (p.status === "bg") {
      addSession({ projectId: p.id, parentId: null, kind: "ghostty", name: "zsh", driver: "ghostty", worktree: "wt/main-1", status: "ghostty", streaming: false, tokensNum: 0, ctxPct: 0, pos: { x: 0.85, y: 0.4 }, slimPos: { x: 0.5, yPx: 96 + 88 * count } });
    }
  });

  /* --- Approvals -------------------------------------------------------- */
  var COMMANDS = [
    "git push origin feat/pane-strip", "rm -rf dist/ && npm run build", "cargo test --workspace", "npm install --save-dev vitest@latest",
    "git rebase main", "psql -f migrations/0042_add_index.sql", "docker compose up -d", "chmod +x scripts/release.sh"
  ];
  var approvals = [];
  sessions.filter(function (s) { return s.status === "waiting"; }).forEach(function (s, i) {
    approvals.push({ id: "a" + (i + 1), projectId: s.projectId, agentId: s.id, agentName: s.name, command: COMMANDS[i % COMMANDS.length], status: "pending", createdAt: NOW - (i * 3 + 1) * 60000 });
  });
  for (var h = 0; h < 6; h++) {
    var hs = pick(sessions.filter(function (s) { return s.kind === "harness"; }));
    approvals.push({ id: "a" + (approvals.length + 1), projectId: hs.projectId, agentId: hs.id, agentName: hs.name, command: pick(COMMANDS), status: h % 3 === 0 ? "denied" : "approved", createdAt: NOW - (h + 2) * 900000 });
  }

  /* --- Kanban tasks ----------------------------------------------------- */
  var TAGS = ["Future Plan", "Feature", "Infra", "Test", "Security"];
  var TASK_TITLES = [
    "Rotate JWKS keys with a grace window", "Virtualize the event list", "Persist pane widths per project", "Add retry with backoff to the router queue",
    "Document the PTY lifecycle", "Harden approval prompts against prompt injection", "Snapshot tests for the graph layout", "Drop the legacy config loader",
    "Detect stale worktrees on launch", "Batch token usage telemetry", "Keyboard resizing for splitters", "Crash recovery banner copy",
    "Reduce cold start below 400 ms", "Mask secrets in the event bus", "Offline queue for router commands", "Per-project board columns"
  ];
  var COLUMNS = ["future", "future", "future", "in_progress", "review", "done", "done"];
  var tasks = [];
  for (var t = 0; t < 120; t++) {
    var proj = t < 22 ? focused : projects[int(0, projects.length - 1)];
    var col = COLUMNS[t % COLUMNS.length];
    var linked = col === "in_progress" || col === "review" ? sessions.filter(function (s) { return s.projectId === proj.id && s.kind === "harness"; }) : [];
    tasks.push({
      id: "t" + (t + 1), projectId: proj.id, column: col, tag: col === "future" ? "Future Plan" : TAGS[1 + (t % 4)],
      title: TASK_TITLES[t % TASK_TITLES.length] + (t >= TASK_TITLES.length ? " (" + (Math.floor(t / TASK_TITLES.length) + 1) + ")" : ""),
      description: "Sample task used to exercise the board. Acceptance notes and links would appear here.",
      agentId: linked.length ? linked[t % linked.length].id : null
    });
  }

  /* --- Event bus -------------------------------------------------------- */
  var EVENT_TEMPLATES = [
    "started in {wt}", "requested approval to run a command", "approval granted", "finished: 42 passed, 0 failed", "finished: 41 passed, 1 failed",
    "edited 3 files", "spawned a subagent", "context at {ctx}%", "paused by user", "resumed", "moved card to Review", "opened a pull request",
    "PTY resized to 118\u00d742", "exited with code 0", "exited with code 137", "network request retried (attempt 2)", "attached to pane", "detached from pane"
  ];

  /* Newest first: each event is 0.9 to 4.2 seconds older than the one before. */
  var eventClock = NOW;
  function makeEvent(i) {
    var s = sessions[Math.floor(rand() * sessions.length)];
    var msg = EVENT_TEMPLATES[Math.floor(rand() * EVENT_TEMPLATES.length)].replace("{wt}", s.worktree).replace("{ctx}", String(int(10, 95)));
    eventClock -= int(900, 4200);
    return { id: "e" + (i + 1), timestamp: eventClock, projectId: s.projectId, agentId: s.id, message: msg };
  }

  var events = [];
  for (var e = 0; e < 600; e++) events.push(makeEvent(e));

  /** Build n events for virtualization tests. Deterministic for a given n. */
  function largeEvents(n) {
    var saved = rand;
    var savedClock = eventClock;
    rand = mulberry32(7 + n);
    eventClock = NOW;
    var out = new Array(n);
    for (var i = 0; i < n; i++) out[i] = makeEvent(i);
    rand = saved;
    eventClock = savedClock;
    return out;
  }

  /* --- Workspaces, functions and agent activity (graph revision 2) ------
     Added after the seeded data above and drawn from a second generator, so
     nothing that existed before changes.

     Workspace: a named group of projects; a project is in exactly one.
     fn:        the function an agent was spawned for (planner, executor ...).
     hooks:     whether the agent's CLI reports its actions. In the product
                this comes from the provider's data file; here one session
                has it off so the "no activity" state can be seen.
     ---------------------------------------------------------------------- */
  var workspaces = [{ id: "w1", name: "Platform" }, { id: "w2", name: "Apps" }, { id: "w3", name: "Data" }];
  projects.forEach(function (p, i) { p.workspaceId = workspaces[Math.floor(i / 8)].id; });

  var FN_OF = { design: "design", test: "testing", refactor: "refactor", docs: "executor", review: "auditor", migration: "executor", perf: "executor", security: "security", release: "executor" };
  sessions.forEach(function (s) {
    if (s.kind !== "harness") { s.fn = null; s.hooks = false; return; }
    var parent = s.parentId ? sessions.filter(function (x) { return x.id === s.parentId; })[0] : null;
    s.fn = parent ? parent.fn : FN_OF[s.name.split(" ")[0]] || "executor";
    s.hooks = s.id !== "s4";
  });

  var ACTIONS = [
    ["command", "npm test -- panes"], ["command", "cargo test --workspace"], ["command", "git status -sb"], ["command", "npm run lint"],
    ["edit", "src/panes/strip.ts"], ["edit", "src/panes/splitter.ts"], ["edit", "src/graph/layout.ts"], ["edit", "docs/pty-lifecycle.md"],
    ["read", "src/panes/strip.ts"], ["read", "package.json"], ["read", "src/router/queue.ts"],
    ["tool", "search: \"pane width\""], ["tool", "fetch: design tokens"], ["message", "Summarised the change"], ["message", "Proposed a plan with 4 steps"]
  ];
  var actRand = mulberry32(4242);
  function makeActions(s, n) {
    var out = [];
    var at = NOW - Math.floor(actRand() * 20000);
    for (var i = 0; i < n; i++) {
      var a = ACTIONS[Math.floor(actRand() * ACTIONS.length)];
      var failed = a[0] === "command" && actRand() > 0.85;
      out.push({ id: s.id + "-a" + (n - i), at: at, kind: a[0], detail: a[1], result: failed ? "error" : "done" });
      at -= 4000 + Math.floor(actRand() * 90000);
    }
    /* The newest action reflects what the agent is doing now. */
    if (out.length) {
      if (s.status === "running") out[0].result = "running";
      else if (s.status === "waiting") { out[0].kind = "approval"; out[0].result = "waiting"; }
      else if (s.status === "error") { out[0].kind = "command"; out[0].detail = "npm run build"; out[0].result = "error"; }
    }
    return out;
  }
  var actions = {};
  sessions.forEach(function (s) {
    if (s.kind !== "harness" || !s.hooks) return;
    actions[s.id] = makeActions(s, s.id === "s2" ? 480 : 6 + Math.floor(actRand() * 30));
  });
  /* The waiting agent asked for the command its approval card shows; a parent's list names its sub-agents. */
  approvals.forEach(function (a) { if (a.status === "pending" && actions[a.agentId] && actions[a.agentId][0]) actions[a.agentId][0].detail = a.command; });
  sessions.forEach(function (s) {
    var list = s.parentId ? actions[s.parentId] : null;
    if (list && list.length > 2) { list[2].kind = "spawn"; list[2].detail = s.name; list[2].result = "done"; }
  });

  /* --- Lookups ---------------------------------------------------------- */
  var projectById = {};
  projects.forEach(function (p) { projectById[p.id] = p; });
  var sessionById = {};
  sessions.forEach(function (s) { sessionById[s.id] = s; });

  function countsFor(projectId) {
    var inScope = function (x) { return !projectId || x.projectId === projectId; };
    return {
      approvals: approvals.filter(function (a) { return a.status === "pending" && inScope(a); }).length,
      running: sessions.filter(function (s) { return s.status === "running" && inScope(s); }).length,
      done: tasks.filter(function (k) { return k.column === "done" && inScope(k); }).length
    };
  }

  Talos.mock = {
    now: NOW,
    projects: projects,
    sessions: sessions,
    approvals: approvals,
    tasks: tasks,
    events: events,
    largeEvents: largeEvents,
    projectById: projectById,
    sessionById: sessionById,
    countsFor: countsFor,
    driverLabel: DRIVER_LABEL,
    workspaces: workspaces,
    actions: actions
  };
})(window);
