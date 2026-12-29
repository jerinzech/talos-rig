// SPDX-License-Identifier: Apache-2.0
/* ==========================================================================
   Talos strings and formatting
   --------------------------------------------------------------------------
   All product copy lives here, keyed. Nothing user-facing is written inline
   in app code. English is the only locale in scope; the structure is ready
   for more.

   - t(key, params)       lookup + {placeholder} interpolation
   - plural forms         { one: "...", other: "..." } chosen by Intl.PluralRules
   - number / date        Intl.NumberFormat, Intl.DateTimeFormat, RelativeTimeFormat
   - pseudo-localization  accents every string and pads it by ~35% so layout
                          problems show up before real translation exists

   Static HTML uses  data-i18n="key"  and  data-i18n-attr="aria-label:key".
   ========================================================================== */
(function (global) {
  "use strict";

  var Talos = (global.Talos = global.Talos || {});

  var STRINGS = {
    en: {
      /* Generic actions */
      "action.cancel": "Cancel",
      "action.close": "Close",
      "action.dismiss": "Dismiss",
      "action.retry": "Retry",
      "action.undo": "Undo",
      "action.redo": "Redo",
      "action.save": "Save",
      "action.delete": "Delete",
      "action.approve": "Approve",
      "action.deny": "Deny",
      "action.open": "Open",
      "action.copy": "Copy",
      "action.learnMore": "Learn more",

      /* Status language */
      "status.waiting": "Waiting for approval",
      "status.running": "Running",
      "status.done": "Completed",
      "status.idle": "Idle",
      "status.error": "Error",
      "status.exited": "Exited",
      "status.starting": "Starting",
      "status.terminal": "Terminal",
      "status.live": "Streaming output",

      "signals.approvals": { one: "{count} approval pending", other: "{count} approvals pending" },
      "signals.running": { one: "{count} agent running", other: "{count} agents running" },
      "signals.done": { one: "{count} task completed", other: "{count} tasks completed" },

      /* Components */
      "table.rows": { one: "{count} row", other: "{count} rows" },
      "table.rendered": "{rendered} of {total} rows in the DOM",
      "table.empty.title": "No events yet",
      "table.empty.desc": "Events appear here as orchestrators, agents and terminals do work.",
      "table.error.title": "Events could not be loaded",
      "table.error.desc": "The Talos core did not respond. Your sessions are not affected.",
      "table.loading": "Loading events",
      "table.sortAsc": "Sorted ascending",
      "table.sortDesc": "Sorted descending",

      "palette.placeholder": "Search commands, projects and sessions",
      "palette.label": "Command palette",
      "palette.empty": "No matches for \u201c{query}\u201d",
      "palette.emptyHint": "Try a project name, an agent name, or a command such as \u201cnew terminal\u201d.",
      "palette.results": { one: "{count} result", other: "{count} results" },
      "palette.hint.navigate": "Navigate",
      "palette.hint.run": "Run",
      "palette.hint.close": "Close",
      "palette.loading": "Searching",

      "toast.region": "Notifications",
      "toast.dismiss": "Dismiss notification",

      "dialog.close": "Close dialog",

      "splitter.label": "Resize {name}",
      "splitter.value": "{name}: {size} pixels wide",

      "panel.collapse": "Collapse {name}",
      "panel.expand": "Expand {name}",

      "menu.submenu": "submenu",

      /* Test toolbar */
      /* ---- App shell (index.html) ---- */
      "app.skip": "Skip to centre stage",
      "app.menubar": "Menu bar",
      "app.harness": "Prototype controls",
      "app.harness.window": "Window",
      "app.harness.min": "Min 1120\u00d7700",
      "app.harness.default": "Default 1440\u00d7900",
      "app.harness.max": "Maximized",
      "app.harness.simulate": "Simulate",
      "app.harness.showcase": "Components",
      "app.sim.crash": "Unexpected Quit and Relaunch",
      "app.sim.update": "Update Ready",
      "app.sim.resetLayout": "Clear Saved Layout and Reload",

      "app.window.controls": "Window controls",
      "app.window.close": "Close window",
      "app.window.minimize": "Minimize window",
      "app.window.zoom": "Zoom window",
      "app.window.maximize": "Maximize window",
      "app.window.restore": "Restore window size",
      "app.window.mainMenu": "Main menu",
      "app.window.search": "Search or run a command",
      "app.window.minimized.title": "Talos is minimized",
      "app.window.minimized.desc": "Sessions keep running. Approvals still arrive as notifications.",
      "app.window.minimized.action": "Restore Window",
      "app.window.closed.title": "Talos is closed",
      "app.window.closed.desc": "Reopening restores your last layout.",
      "app.window.closed.action": "Reopen Talos",
      "app.window.closed.note": "Prototype note: whether running sessions survive a quit is an open question for the core.",

      "app.rail.left": "Projects and sessions",
      "app.rail.right": "Events and approvals",
      "app.rail.expand": "Expand rail",
      "app.panel.p1": "Projects",
      "app.panel.p2": "Agents & PTYs",
      "app.panel.p3": "Event Bus",
      "app.panel.p4": "Approvals & Rig",
      "app.panel.collapse": "Collapse Panel",
      "app.panel.expand": "Expand Panel",
      "app.panel.collapseRail": "Collapse Rail",
      "app.split.railLeft": "left rail",
      "app.split.railRight": "right rail",
      "app.split.p1": "Projects panel",
      "app.split.p3": "Event Bus panel",
      "app.split.graph": "graph",
      "app.split.pane": "{name} pane",

      "app.stage": "Centre stage",
      "app.stage.bar": "Project actions",
      "app.graph": "Workflow graph",
      "app.graph.dock": "Projects",
      "app.graph.nodes": "Agents and terminals in {project}",
      "app.graph.lineage": "{name} and its sub-agents",
      "app.graph.focus": "in focus",
      "app.graph.project.label": "{name}, project, {state}. {signals}",
      "app.graph.node.label": "{name}, {fn}, {status}, {driver}",
      "app.graph.node.terminal": "{name}, terminal, {driver}",
      "app.graph.node.sub": "sub-agent of {parent}",
      "app.graph.node.pane": "open in pane {n}",
      "app.graph.node.live": "streaming output",
      "app.graph.hint": "Arrow keys move between nodes. Enter opens the pane. {key} shows what an agent did. Type a name to jump to it.",
      "app.graph.activity.of": "Show activity of {name}",
      "app.graph.back": "Back to {project}",
      "app.graph.zoomed": { one: "Showing activity of {name}. {count} action.", other: "Showing activity of {name}. {count} actions." },
      "app.graph.zoomedOut": "Showing {project}.",
      "app.activity": "Activity",
      "app.activity.list": "Activity of {name}, newest first",
      "app.activity.count": { one: "{count} action", other: "{count} actions" },
      "app.activity.kind.command": "Ran a command",
      "app.activity.kind.edit": "Edited a file",
      "app.activity.kind.read": "Read a file",
      "app.activity.kind.tool": "Called a tool",
      "app.activity.kind.approval": "Asked for approval",
      "app.activity.kind.spawn": "Started a sub-agent",
      "app.activity.kind.message": "Replied",
      "app.activity.empty.title": "No activity yet",
      "app.activity.empty.desc": "Actions appear here as the agent works.",
      "app.activity.nohooks.title": "This CLI does not report its actions",
      "app.activity.nohooks.desc": "Its output is in the pane.",
      "app.activity.paused": "Paused. New actions arrive when the core reconnects.",
      "app.activity.partial": { one: "Showing the latest {count}. Older actions are loading.", other: "Showing the latest {count}. Older actions are loading." },
      "app.activity.shown": "Showing {name} at {time}.",
      "app.activity.show": "Show in Pane",
      "app.activity.copy": "Copy Detail",
      "app.activity.detail": "Detail",
      "app.pane.jumped": "Output from {time}",
      "app.pane.live": "Back to Live",
      "app.msg.noAgent": "Select an agent first.",
      "app.msg.terminalNoActivity": "A terminal has no activity list. Its output is in the pane.",
      "fn.planner": "Planner",
      "fn.executor": "Executor",
      "fn.auditor": "Auditor",
      "fn.design": "Design",
      "fn.refactor": "Refactor",
      "fn.security": "Security",
      "fn.testing": "Testing",
      "app.graph.more": { one: "{count} more project", other: "{count} more projects" },
      "app.graph.switch": "Project",
      "app.graph.background": "running in background",
      "app.graph.inactive": "inactive",
      "app.graph.panesHidden": { one: "{count} pane hidden", other: "{count} panes hidden" },
      "app.graph.showPanes": "Show Panes",
      "app.strip": "Open panes",

      "app.pane.number": "Pane",
      "app.pane.toolbar": "{name} pane",
      "app.pane.terminal": "Terminal: {name}",
      "app.pane.geometry": "{cols} columns by {rows} rows",
      "app.pane.attaching": "Attaching to {tty}",
      "app.pane.starting": "Starting {driver}\u2026",
      "app.pane.stale": "Last known output. Input resumes when the core reconnects.",
      "app.pane.waitingNetwork": "Waiting for network. Output shown may be out of date.",
      "app.pane.exited": "The process exited with code {code}.",
      "app.pane.restart": "Restart",
      "app.pane.more": "More pane actions",
      "app.pane.board": "Board",
      "app.pane.boardTitle": "Board \u00b7 {project}",

      "app.router.label": "Router prompt",
      "app.router.placeholder": "Ask the router: @project, /command or !shell",
      "app.router.hint": "Type @ to address a project, slash for a command, or an exclamation mark for a shell command.",
      "app.router.send": "Send",
      "app.router.sent": "Sent to the {project} orchestrator.",
      "app.router.queued": { one: "Queued. {count} command will be sent when the connection returns.", other: "Queued. {count} commands will be sent when the connection returns." },
      "app.router.flushing": { one: "Sending {count} queued command\u2026", other: "Sending {count} queued commands\u2026" },
      "app.router.flushed": { one: "{count} queued command sent", other: "{count} queued commands sent" },

      "app.status.connected": "Core connected",
      "app.status.connectedDesc": "Talos core is running on this machine.",
      "app.status.reconnecting": "Core reconnecting (attempt {attempt})",
      "app.status.disconnected": "Core disconnected",
      "app.status.offline": "Offline",
      "app.status.offlineQueued": { one: "Offline \u00b7 {count} command queued", other: "Offline \u00b7 {count} commands queued" },
      "app.status.restoring": "Restoring session\u2026",
      "app.status.noProject": "No project",
      "app.status.update": "Update ready",
      "app.status.layoutRestored": "Layout restored from your last session.",
      "app.statusbar": "Status bar",

      "app.banner.offline.title": "You are offline.",
      "app.banner.offline.body": "Local agents, terminals and the board keep working. Agents that need the network are paused.",
      "app.banner.offline.queued": { one: "{count} router command is queued.", other: "{count} router commands are queued." },
      "app.banner.core.title": "Lost connection to the Talos core.",
      "app.banner.core.body": "Sessions keep running. Output shown may be out of date.",
      "app.banner.core.trying": "Trying again (attempt {attempt} of 3)\u2026",
      "app.banner.core.wait": { one: "No response. Trying again in {count} second (attempt {attempt} of 3).", other: "No response. Trying again in {count} seconds (attempt {attempt} of 3)." },
      "app.banner.core.ok": "Reconnected to the Talos core",
      "app.banner.core.okDesc": "Connected on attempt 3. Panes are live again.",
      "app.banner.partial": "Restoring your last session: {done} of {total} sessions reconnected.",
      "app.banner.crash.title": "Talos quit unexpectedly.",
      "app.banner.crash.body": { one: "Your layout was restored and {count} session reconnected. Nothing was sent to any agent while Talos was closed.", other: "Your layout was restored and {count} sessions reconnected. Nothing was sent to any agent while Talos was closed." },
      "app.banner.update.title": "A Talos update is ready.",
      "app.banner.update.body": "It installs the next time you quit. Running sessions are not interrupted now.",
      "app.banner.update.notes": "Release Notes",

      "app.empty.firstRun.title": "Add your first project",
      "app.empty.firstRun.desc": "Talos works on local repositories. Choose a folder and Talos creates an orchestrator for it. Nothing leaves your machine.",
      "app.empty.noSessions.title": "No agents in this project",
      "app.empty.noSessions.desc": "Spawn an agent to start work, or open a terminal in the project folder.",
      "app.empty.noSessionsYet.title": "No sessions yet",
      "app.empty.noSessionsYet.desc": "Agents and terminals appear here once a project exists.",
      "app.empty.noEvents.title": "No events yet",
      "app.empty.noEvents.desc": "Events appear here as orchestrators, agents and terminals do work.",
      "app.empty.noApprovals.title": "Nothing needs you",
      "app.empty.noApprovals.desc": "When an agent asks permission to run a command, it appears here.",
      "app.empty.denied.title": "Talos cannot read this folder",
      "app.empty.denied.desc": "{os} has not given Talos access to {path}. Nothing is read until you allow it.",
      "app.empty.denied.choose": "Choose Folder Again\u2026",
      "app.empty.denied.how": "How to Allow Access",
      "app.os.macos": "macOS",
      "app.os.windows": "Windows",
      "app.os.linux": "The system",
      "app.loading.projects": "Loading projects",
      "app.loading.sessions": "Loading sessions",
      "app.loading.graph": "Loading the graph",
      "app.partial.more": { one: "Connecting to {count} more session\u2026", other: "Connecting to {count} more sessions\u2026" },
      "app.session.waitingNetwork": "Waiting for network",
      "app.session.noAccess": "No folder access",
      "app.approvals.pending": { one: "{count} approval pending", other: "{count} approvals pending" },

      "app.msg.focused": "Focused {project}.",
      "app.msg.opened": "Opened {name} in pane {n}.",
      "app.msg.paneFocus": "Pane {n}: {name}.",
      "app.msg.noPanes": "No panes are open.",
      "app.msg.noPane": "There is no pane {n}.",
      "app.msg.noProjectN": "There is no project {n}.",
      "app.msg.noApprovals": "No approvals pending.",
      "app.msg.approval": "Approval {n} of {total}: {name} in {project}.",
      "app.msg.cleared": "Cleared {name}.",
      "app.msg.undone": "Undid: {label}.",
      "app.msg.redone": "Redid: {label}.",
      "app.msg.nothingUndo": "Nothing to undo.",
      "app.msg.nothingRedo": "Nothing to redo.",
      "app.msg.system": "Copy and Paste are handled by the system in the native app.",
      "app.msg.needPane": "Focus a pane first.",
      "app.msg.needProject": "Add a project first.",
      "app.msg.unavailable": "Not available until the core reconnects.",
      "app.msg.updated": "Simulated: an update was downloaded.",

      "app.toast.detached": "Detached {name}",
      "app.toast.detachedDesc": "The session keeps running. Open it again from the graph or Panel 2.",
      "app.toast.interrupt": "Interrupt sent to {name}",
      "app.toast.ended": "Ended {name}",
      "app.toast.spawnFail": "{name} could not start",
      "app.toast.spawnFailDesc": "The driver did not respond, so the agent was removed again. Your instruction was not sent.",
      "app.toast.spawned": "{name} is ready",
      "app.toast.restarted": "{name} restarted",
      "app.toast.reset": "Layout reset",
      "app.toast.terminal": "Opened {name}",

      "app.undo.detach": "Detach {name}",
      "app.undo.move": "Move {name}",
      "app.undo.panel": "Toggle {name}",
      "app.undo.rail": "Toggle {name}",

      "app.end.title": "End {name}?",
      "app.end.body": "The process is stopped and its PTY is closed. Unsaved work inside the session is lost. This cannot be undone.",
      "app.end.confirm": "End Session",
      "app.end.target": "{project} \u00b7 {tty}",

      "app.spawn.title": "Spawn agent",
      "app.spawn.in": "In {project} \u00b7 {path}",
      "app.spawn.name": "Name",
      "app.spawn.nameError": "Give the agent a name, for example \u201creview agent\u201d.",
      "app.spawn.driver": "Driver",
      "app.spawn.task": "First instruction",
      "app.spawn.taskPlaceholder": "Describe what this agent should do",
      "app.spawn.taskHint": "Optional. You can also type into the agent once it starts.",
      "app.spawn.submit": "Spawn Agent",
      "app.spawn.protoHint": "Prototype: name it \u201cfail\u201d to see a failed start roll back.",

      "app.settings.title": "Settings",
      "app.settings.appearance": "Appearance",
      "app.shortcuts.title": "Keyboard shortcuts",
      "app.shortcuts.command": "Command",
      "app.shortcuts.keys": "Shortcut",
      "app.shortcuts.alias": "In this browser prototype",
      "app.shortcuts.note": "A focused terminal keeps its plain keys and its Ctrl chords. Shortcuts the browser reserves have an Alt alias here.",
      "app.about.title": "Talos",
      "app.about.body": "HTML prototype, phase 3: all screens. Sample data only.",

      /* --- Phase 3: screens --------------------------------------------- */
      "app.panemap": "Open panes",
      "app.banner.crash.ended": { one: "{count} session had ended and shows as exited: {names}.", other: "{count} sessions had ended and show as exited: {names}." },
      "app.update.checking": "Checking for updates\u2026",
      "app.update.failed": "Could not check for updates",
      "app.update.failedDesc": "Talos will try again later.",
      "app.update.none": "Talos is up to date",
      "app.sim.reject": "Core Rejects the Next Change",
      "app.sim.note": "Simulated in this prototype.",
      "app.msg.rejectArmed": "The next approval or board change will be rejected by the core.",
      "app.msg.rejectOff": "Rejection cancelled.",
      "app.msg.copied": "Copied {what}.",
      "app.msg.dragCancelled": "Move cancelled.",
      "app.filter.current": "Current",
      "app.filter.all": "All",
      "app.shortcuts.move": "Move the focused node or card",
      "app.shortcuts.approve": "Approve the focused request",
      "app.shortcuts.deny": "Deny the focused request",
      "app.shortcuts.newCard": "New card, in the board",

      "app.p1.focused": "Focused",
      "app.p1.background": "Background",
      "app.p1.inactive": "Inactive",
      "app.p1.ptys": { one: "{count} PTY", other: "{count} PTYs" },
      "app.p1.tasks": "{done} of {total} tasks completed",
      "app.p1.countsPending": "Counts not reported yet",
      "app.p2.filter": "Sessions shown",

      "app.p3.filter": "Filter events",
      "app.p3.scope": "Events shown",
      "app.p3.openPane": "Open Agent Pane",
      "app.p3.copyMessage": "Copy Message",
      "app.p3.copyLink": "Copy Link to Agent",
      "app.p3.message": "the message",
      "app.p3.link": "the link",
      "app.p3.noMatch": "No events match \u201c{query}\u201d",
      "app.p3.noMatchDesc": "The filter looks at the message, the agent and the project.",
      "app.p3.clear": "Clear Filter",
      "app.p3.fresh": { one: "{count} new event", other: "{count} new events" },
      "app.p3.paused": "Paused. New events arrive when the core reconnects.",
      "app.p3.earlier": "Loading earlier events\u2026",
      "app.loading.events": "Loading events",
      "app.loading.approvals": "Loading approvals",
      "app.loading.board": "Loading the board",

      "app.p4.pendingHeading": "Pending approvals",
      "app.p4.cardLabel": "Approval {n} of {total}: {agent} in {project}",
      "app.p4.approved": "Approved for {name}.",
      "app.p4.denied": "Denied for {name}.",
      "app.p4.rejectApprove": "Could not approve",
      "app.p4.rejectDeny": "Could not deny",
      "app.p4.rejectDesc": "The core did not accept the decision. The request from {name} is pending again.",
      "app.p4.paused": "Decisions are paused until the core reconnects.",
      "app.p4.allTitle": { one: "Approve {count} command?", other: "Approve all {count} commands?" },
      "app.p4.allBody": "Each command runs as soon as it is approved. This cannot be undone.",
      "app.p4.allConfirm": { one: "Approve {count} Command", other: "Approve {count} Commands" },
      "app.p4.allDone": { one: "{count} command approved", other: "{count} commands approved" },
      "app.p4.recent": "Recent decisions",
      "app.p4.wasApproved": "Approved {time}",
      "app.p4.wasDenied": "Denied {time}",
      "app.p4.rig": "Rig telemetry",
      "app.p4.agent": "Agent",
      "app.p4.tokens": "Tokens",
      "app.p4.context": "Context used",
      "app.p4.ctxLabel": "Context used by {name}",
      "app.p4.ctxHigh": "{pct} used. Getting full.",
      "app.p4.ctxFull": "{pct} used. Nearly full.",
      "app.scope.label": "Scope summary",
      "app.scope.counts": "Counts for scope: {scope}",
      "app.scope.workspaceTip": "Workspace: {name}",
      "app.scope.approvals": "need you",
      "app.scope.approvals.full": { one: "{count} approval needs you. Show approvals.", other: "{count} approvals need you. Show approvals." },
      "app.scope.running": "running",
      "app.scope.running.full": { one: "{count} agent running. Show running agents.", other: "{count} agents running. Show running agents." },
      "app.scope.done": "completed",
      "app.scope.done.full": { one: "{count} task completed. Open the board.", other: "{count} tasks completed. Open the board." },
      "app.scope.noneRunning": "No agent is running.",

      "app.board.col.future": "Future Plans",
      "app.board.col.in_progress": "Building",
      "app.board.col.review": "Review",
      "app.board.col.done": "Completed",
      "app.board.sum": { one: "{count} card", other: "{count} cards" },
      "app.board.new": "New Card",
      "app.board.newTitle": "New card",
      "app.board.editTitle": "Card details",
      "app.board.add": "Add Card",
      "app.board.edit": "Edit Card\u2026",
      "app.board.view": "View Card\u2026",
      "app.board.moveTo": "Move To",
      "app.board.dispatch": "Dispatch",
      "app.board.delete": "Delete Card",
      "app.board.more": "More actions for {title}",
      "app.board.openAgent": "Open {name}, {status}",
      "app.board.connecting": "Connecting\u2026",
      "app.board.cardPos": "{column}, {n} of {total}",
      "app.board.keys": "Arrow keys move between cards. Alt with an arrow key moves the card. Enter opens it. N adds a card. Delete removes it.",
      "app.board.moved": "Moved to {column}, position {n} of {total}.",
      "app.board.atEnd": "The card cannot move further that way.",
      "app.board.added": "Added \u201c{title}\u201d to {column}.",
      "app.board.saved": "Saved \u201c{title}\u201d.",
      "app.board.deleted": "Card deleted",
      "app.board.deleteTitle": "Delete \u201c{title}\u201d?",
      "app.board.deleteBusy": "Its agent, {name}, keeps running. You can undo the deletion.",
      "app.board.deleteConfirm": "Delete Card",
      "app.board.dispatched": "Dispatched \u201c{title}\u201d to {name}. The card is in {column}.",
      "app.board.dispatchBack": "\u201c{title}\u201d is back in {column} because the agent did not start.",
      "app.board.readOnly": "The board is read-only until the core reconnects.",
      "app.board.rejected": "Could not save the change",
      "app.board.rejectedMove": "Could not move the card",
      "app.board.rejectedDelete": "Could not delete the card",
      "app.board.rejectedAdd": "Could not add the card",
      "app.board.rejectedDesc": "The core did not accept the change, so the board is as it was before.",
      "app.board.empty.title": "No plans yet",
      "app.board.empty.desc": "Add a card for the next thing to build, or type /plan in the router.",
      "app.board.colEmpty": "Drop a card here",
      "app.board.colEmptyRo": "No cards",
      "app.board.field.title": "Title",
      "app.board.field.titleError": "Give the card a title.",
      "app.board.field.desc": "Description",
      "app.board.field.tag": "Tag",
      "app.board.field.column": "Column",
      "app.board.field.agent": "Linked agent",
      "app.board.field.noAgent": "None",
      "app.board.field.agentHint": "The card shows this agent\u2019s status. Dispatch links one for you.",
      "app.undo.cardMove": "Move \u201c{title}\u201d",
      "app.undo.cardAdd": "Add \u201c{title}\u201d",
      "app.undo.cardEdit": "Edit \u201c{title}\u201d",
      "app.undo.cardDelete": "Delete \u201c{title}\u201d",

      "app.router.suggestions": "Suggestions",
      "app.router.noProject": "Add a project first.",
      "app.router.waiting": "Waiting for the core\u2026",
      "app.router.denied": "Talos cannot run commands in a folder it cannot read.",
      "app.router.target": "Runs in {project} \u00b7 {path} \u00b7 new terminal",
      "app.router.unknown": "There is no /{name} command. Try {list}.",
      "app.router.planEmpty": "Type the plan after /plan, for example: /plan add an offline queue",
      "app.router.planned": "Added to Future Plans in {project}.",
      "app.router.shellEmpty": "Type a command after the exclamation mark.",
      "app.router.ran": "Running in a new terminal in {project}.",
      "app.router.noSuch": "There is no project named \u201c{name}\u201d.",
      "app.router.opt.focused": "Focused project",
      "app.router.opt.project": "Project",
      "app.router.cmd.plan": "Add a card to Future Plans",
      "app.router.cmd.kanban": "Open the board",
      "app.router.cmd.ghostty": "Open a new terminal",
      "app.router.cmd.spawn": "Spawn an agent",
      "app.router.cmd.approve-all": "Review and approve every pending command",

      "app.settings.keyboard": "Keyboard",
      "app.settings.notifications": "Notifications",
      "app.settings.privacy": "Privacy",
      "app.settings.updates": "Updates",
      "app.settings.theme": "Theme",
      "app.settings.theme.light": "Light",
      "app.settings.theme.dark": "Dark",
      "app.settings.theme.high-contrast": "High contrast",
      "app.settings.density": "Density",
      "app.settings.density.comfortable": "Comfortable",
      "app.settings.density.compact": "Compact",
      "app.settings.scale": "Text size",
      "app.settings.scale.100": "100%",
      "app.settings.scale.125": "125%",
      "app.settings.scale.150": "150%",
      "app.settings.motion": "Reduce motion",
      "app.settings.motion.full": "Off",
      "app.settings.motion.reduced": "On",
      "app.settings.appearanceHint": "Theme, text size and motion follow the system until you choose here.",
      "app.settings.notify.intro": "Talos can notify you while it is in the background. Choose what is worth an interruption.",
      "app.settings.notify.approval": "An agent asks for approval",
      "app.settings.notify.finished": "An agent finishes",
      "app.settings.notify.exited": "A session exits unexpectedly",
      "app.settings.notify.network": "The network is lost or restored",
      "app.settings.notify.askTitle": "Allow notifications from Talos?",
      "app.settings.notify.askBody": "Talos uses them to tell you when an agent is waiting for your approval while you work in another app. This stands in for the system prompt.",
      "app.settings.notify.allow": "Allow",
      "app.settings.notify.dontAllow": "Don\u2019t Allow",
      "app.settings.notify.deniedTitle": "Notifications are turned off for Talos.",
      "app.settings.notify.denied.macos": "Turn them on in System Settings, under Notifications.",
      "app.settings.notify.denied.windows": "Turn them on in Settings, under System, then Notifications.",
      "app.settings.notify.denied.linux": "Turn them on in the system settings, under Notifications.",
      "app.settings.notify.openSettings.macos": "Open System Settings",
      "app.settings.notify.openSettings.windows": "Open Settings",
      "app.settings.notify.openSettings.linux": "Open Settings",
      "app.settings.notify.reset": "Notifications can be turned on again",
      "app.settings.privacy.lead": "Talos keeps a local log to help diagnose problems.",
      "app.settings.privacy.logged": "Logged",
      "app.settings.privacy.loggedList": "App events such as start, quit and update; connection changes; errors. Each with its time.",
      "app.settings.privacy.never": "Never logged",
      "app.settings.privacy.neverList": "Terminal content, commands, prompts, file contents and the details of approvals.",
      "app.settings.privacy.where": "Where",
      "app.settings.privacy.whereText": "In the Talos log folder on this machine.",
      "app.settings.privacy.reveal.macos": "Show Log Folder in Finder",
      "app.settings.privacy.reveal.windows": "Show Log Folder in File Explorer",
      "app.settings.privacy.reveal.linux": "Open Log Folder",
      "app.settings.privacy.revealed": "Log folder opened",
      "app.settings.updates.auto": "Check for updates automatically",
      "app.settings.updates.autoHint": "An update installs the next time you quit. Running sessions are not interrupted.",
      "app.settings.updates.version": "Version",

      "app.add.title": "Add project",
      "app.add.againTitle": "Choose the folder again",
      "app.add.sim": "The app opens the system folder picker here. These folders stand in for it.",
      "app.add.legend": "Folder",
      "app.add.kind.ok": "Git repository",
      "app.add.kind.nogit": "Not a Git repository",
      "app.add.kind.refused": "Protected by the system",
      "app.add.kind.regrant": "This project\u2019s folder",
      "app.add.submit": "Add Project",
      "app.add.grant": "Choose Folder",
      "app.add.errNoGit": "This folder is not a Git repository. Choose a repository, or run git init there first.",
      "app.add.errRefused": "{os} did not give Talos access to {path}. Choose another folder, or allow access and try again.",
      "app.add.errDuplicate": "{name} is already a project.",
      "app.add.added": "{name} added",
      "app.add.addedDesc": "Its orchestrator is ready. Spawn an agent or open a terminal to start.",
      "app.add.granted": "Talos can read {name} again",

      "app.help.access.title": "Allow access to the folder",
      "app.help.access.lead": "Talos reads a project folder only after the system allows it.",
      "app.help.access.macos.1": "Open System Settings and choose Privacy & Security.",
      "app.help.access.macos.2": "Choose Files & Folders and find Talos in the list.",
      "app.help.access.macos.3": "Turn on access, then come back and choose the folder again.",
      "app.help.access.windows.1": "Open Settings and choose Privacy & security, then File system.",
      "app.help.access.windows.2": "Make sure apps are allowed to access the file system. If Talos is listed, turn it on.",
      "app.help.access.windows.3": "If Talos is not listed, check the folder\u2019s own permissions, then choose the folder again here.",
      "app.help.access.linux.1": "Use Choose Folder Again and pick {path} in the system file chooser.",
      "app.help.access.linux.2": "For a sandboxed install, choosing the folder there is what grants access.",
      "app.help.access.linux.3": "If it is still blocked, check the folder\u2019s permissions for your user account.",
      "app.help.access.note": "The exact steps depend on how Talos is packaged, which is not decided yet.",

      "app.notes.title": "Release notes",
      "app.notes.sample": "Sample text. The real notes come with each update.",
      "app.notes.1": "Pane strip: drag a pane by its header to reorder it.",
      "app.notes.2": "Board: cards can be moved with Alt and the arrow keys.",
      "app.notes.3": "Fixes for reconnecting after the core restarts.",

      "menu.talos": "Talos",
      "menu.file": "File",
      "menu.edit": "Edit",
      "menu.view": "View",
      "menu.project": "Project",
      "menu.session": "Session",
      "menu.window": "Window",
      "menu.help": "Help",
      "menu.theme": "Theme",
      "menu.density": "Density",
      "menu.textSize": "Text Size",
      "menu.panels": "Panels",
      "menu.switchProject": "Switch Project",
      "menu.scope": "Scope",
      "menu.scope.all": "All",
      "menu.scope.workspace": "Workspace",
      "menu.scope.project": "Project",
      "menu.panes": "Panes",
      "menu.movePane": "Move Pane",

      "cmd.about": "About Talos",
      "cmd.updates": "Check for Updates\u2026",
      "cmd.settings": "Settings\u2026",
      "cmd.quit": "Quit Talos",
      "cmd.exit": "Exit",
      "cmd.add-project": "Add Project\u2026",
      "cmd.spawn-agent": "Spawn Agent\u2026",
      "cmd.new-terminal": "New Terminal",
      "cmd.detach": "Detach Pane",
      "cmd.end-session": "End Session\u2026",
      "cmd.undo": "Undo",
      "cmd.redo": "Redo",
      "cmd.copy": "Copy",
      "cmd.paste": "Paste",
      "cmd.clear": "Clear Pane",
      "cmd.palette": "Command Palette",
      "cmd.graph-focus": "Graph Focus",
      "cmd.activity": "Show Activity",
      "cmd.rail-left": "Left Rail",
      "cmd.rail-right": "Right Rail",
      "cmd.reset-layout": "Reset Layout",
      "cmd.board": "Open Board",
      "cmd.router": "Focus Router",
      "cmd.interrupt": "Interrupt",
      "cmd.next-approval": "Next Approval",
      "cmd.approve-all": "Approve All\u2026",
      "cmd.move-left": "Move Pane Left",
      "cmd.move-right": "Move Pane Right",
      "cmd.reset-width": "Reset Pane Width",
      "cmd.minimize": "Minimize",
      "cmd.zoom": "Zoom",
      "cmd.focus-next": "Focus Next Region",
      "cmd.focus-prev": "Focus Previous Region",
      "cmd.shortcuts": "Keyboard Shortcuts",
      "cmd.open-pane": "Open Pane",
      "cmd.focus-pane": "Focus Pane",
      "cmd.focus-project": "Focus Project",
      "cmd.pane-n": "Focus Pane 1\u20139",
      "cmd.project-n": "Switch to Project 1\u20139",
      "cmd.panel-n": "Toggle Panel 1\u20134",
      "cmd.group.commands": "Commands",
      "cmd.group.projects": "Projects",
      "cmd.group.sessions": "Sessions",
      "cmd.group.appearance": "Appearance",

      "test.title": "Test toolbar",
      "test.hint": "Ctrl + ` to hide",
      "test.platform": "Platform",
      "test.platform.macos": "macOS",
      "test.platform.windows": "Windows",
      "test.platform.linux": "Linux",
      "test.theme": "Theme",
      "test.theme.light": "Light",
      "test.theme.dark": "Dark",
      "test.theme.high-contrast": "High contrast",
      "test.density": "Density",
      "test.density.comfortable": "Comfortable",
      "test.density.compact": "Compact",
      "test.direction": "Direction",
      "test.direction.ltr": "LTR",
      "test.direction.rtl": "RTL",
      "test.direction.pseudo": "Pseudo +30%",
      "test.state": "Screen state",
      "test.state.success": "Success",
      "test.state.first-run": "First run",
      "test.state.empty": "Empty",
      "test.state.loading": "Loading",
      "test.state.partial": "Partial",
      "test.state.error": "Error",
      "test.state.offline": "Offline",
      "test.state.denied": "Permission denied",
      "test.motion": "Reduced motion",
      "test.motion.full": "Off",
      "test.motion.reduced": "On",
      "test.scale": "Text scale",
      "test.tree": "Tree grows",
      "test.tree.up": "Up",
      "test.tree.down": "Down",
      "test.reset": "Reset"
    }
  };

  var locale = "en";
  var pseudo = false;
  var pluralRules = new Intl.PluralRules(locale);

  /* --- Pseudo-localization -------------------------------------------- */
  var ACCENTS = {
    a: "\u00e5", b: "\u0180", c: "\u00e7", d: "\u00f0", e: "\u00e9", f: "\u0192", g: "\u011d", h: "\u0125", i: "\u00ee", j: "\u0135",
    k: "\u0137", l: "\u013c", m: "\u1e3f", n: "\u00f1", o: "\u00f6", p: "\u00fe", r: "\u0155", s: "\u0161", t: "\u0163", u: "\u00fb",
    w: "\u0175", y: "\u00fd", z: "\u017e",
    A: "\u00c5", B: "\u0181", C: "\u00c7", D: "\u00d0", E: "\u00c9", G: "\u011c", H: "\u0124", I: "\u00ce", J: "\u0134", K: "\u0136",
    L: "\u013b", N: "\u00d1", O: "\u00d6", P: "\u00de", R: "\u0154", S: "\u0160", T: "\u0162", U: "\u00db", W: "\u0174", Y: "\u00dd", Z: "\u017d"
  };

  /** Accent letters, keep {placeholders}, pad by roughly 35%. */
  function pseudoize(str) {
    if (!str || !/[A-Za-z]/.test(str)) return str;
    var parts = String(str).split(/(\{[^}]+\})/);
    var letters = 0;
    var out = parts
      .map(function (part) {
        if (/^\{[^}]+\}$/.test(part)) return part;
        return part.replace(/[A-Za-z]/g, function (ch) {
          letters++;
          return ACCENTS[ch] || ch;
        });
      })
      .join("");
    var pad = Math.max(1, Math.ceil(letters * 0.35));
    var filler = "";
    var vowels = "\u00e9\u00f6\u00e5\u00fb\u00ee";
    /* Padding is broken into short words so it wraps like real text. */
    for (var i = 0; i < pad; i++) filler += (i && i % 5 === 0 ? " " : "") + vowels[i % vowels.length];
    return "[" + out + " " + filler + "]";
  }

  /* --- Lookup ----------------------------------------------------------- */
  function interpolate(str, params) {
    return str.replace(/\{(\w+)\}/g, function (m, key) {
      if (!params || params[key] === undefined) return m;
      var v = params[key];
      return typeof v === "number" ? formatNumber(v) : String(v);
    });
  }

  function t(key, params) {
    var entry = (STRINGS[locale] && STRINGS[locale][key]) || STRINGS.en[key];
    if (entry === undefined) return key; /* visible on purpose: a missing key is a bug */
    if (typeof entry === "object") {
      var n = params && typeof params.count === "number" ? params.count : 0;
      entry = entry[pluralRules.select(n)] || entry.other;
    }
    if (pseudo) entry = pseudoize(entry);
    return interpolate(entry, params);
  }

  /** Add or override strings (screens register their own copy). */
  function extend(map, loc) {
    loc = loc || "en";
    STRINGS[loc] = STRINGS[loc] || {};
    Object.keys(map).forEach(function (k) {
      STRINGS[loc][k] = map[k];
    });
  }

  /* --- Formatting ------------------------------------------------------- */
  var nf = new Intl.NumberFormat(locale);
  var nfCompact = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  var nfPercent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  var dfTime = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  var dfShortTime = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" });
  var dfDate = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  var rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });

  function formatNumber(n) { return nf.format(n); }
  function formatCompact(n) { return nfCompact.format(n); }
  function formatPercent(fraction) { return nfPercent.format(fraction); }
  function formatTime(d) { return dfTime.format(d); }
  function formatShortTime(d) { return dfShortTime.format(d); }
  function formatDate(d) { return dfDate.format(d); }

  function formatRelative(date, now) {
    var diff = (date - (now || Date.now())) / 1000;
    var abs = Math.abs(diff);
    if (abs < 60) return rtf.format(Math.round(diff), "second");
    if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
    if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
    return rtf.format(Math.round(diff / 86400), "day");
  }

  /* --- DOM application -------------------------------------------------- */
  var originals = new WeakMap();
  var SKIP = { SCRIPT: 1, STYLE: 1, CODE: 1, PRE: 1, TEXTAREA: 1, KBD: 1, svg: 1 };

  /** Fill elements that declare data-i18n / data-i18n-attr. */
  function apply(root) {
    root = root || document;
    root.querySelectorAll("[data-i18n]").forEach(function (el) {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    root.querySelectorAll("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(";").forEach(function (pair) {
        var bits = pair.split(":");
        if (bits.length === 2) el.setAttribute(bits[0].trim(), t(bits[1].trim()));
      });
    });
  }

  /** Pseudo-localize static text that is not keyed (showcase documentation).
      User data, terminals and code opt out with data-no-l10n. */
  function walkStatic(root, on) {
    var walker = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        var p = node.parentElement;
        if (!p || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        if (SKIP[p.nodeName] || p.closest("[data-i18n],[data-no-l10n],.term,code,pre,kbd,svg")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      if (on) {
        if (!originals.has(node)) originals.set(node, node.nodeValue);
        var raw = originals.get(node);
        var lead = raw.match(/^\s*/)[0];
        var trail = raw.match(/\s*$/)[0];
        node.nodeValue = lead + pseudoize(raw.trim()) + trail;
      } else if (originals.has(node)) {
        node.nodeValue = originals.get(node);
      }
    });
  }

  function setPseudo(on) {
    on = !!on;
    if (on === pseudo) return;
    pseudo = on;
    apply(document);
    walkStatic(document.body, on);
    document.dispatchEvent(new CustomEvent("talos:l10n-change", { detail: { pseudo: pseudo } }));
  }

  Talos.i18n = {
    t: t,
    extend: extend,
    apply: apply,
    setPseudo: setPseudo,
    isPseudo: function () { return pseudo; },
    pseudoize: pseudoize,
    walkStatic: walkStatic,
    formatNumber: formatNumber,
    formatCompact: formatCompact,
    formatPercent: formatPercent,
    formatTime: formatTime,
    formatShortTime: formatShortTime,
    formatDate: formatDate,
    formatRelative: formatRelative,
    get locale() { return locale; }
  };
  Talos.t = t;
})(window);
