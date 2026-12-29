# Tasks

One file per task. Take the lowest-numbered task whose state is `todo` and whose dependencies are all `done`, unless the owner names one.

## States

| State | Meaning |
|---|---|
| todo | Not started |
| claimed | An agent is working on it; its name is in the file |
| review | Work finished, waiting for the auditor and the owner |
| blocked | Waiting for the owner; the reason is in the report |
| done | Accepted by the owner |

## Working on a task

1. Set `State: claimed` and `Claimed by:` in the task file, and commit that alone first, so other agents see it.
2. Work on a branch named `task/T-nnn`.
3. Read everything under "Read first" before writing anything.
4. A step that begins with **Design step first** or **Stop** means: do that step, report, and wait for the owner.
5. When finished: fill in the report, set `State: review`, update the table below.
6. If you cannot finish: set `State: blocked`, say exactly what is needed, and stop.

## Suggested roles

The role is the function best suited to the task (see GLOSSARY): `planner` for research and task-splitting, `design` for tasks that begin with a design the owner must approve, `executor` for building, `auditor` for checking. Any capable agent may take any task.

## All tasks

| Task | Title | M | Depends on | Role | State |
|---|---|---|---|---|---|
| [T-001](T-001-reconcile-this-context-with-the-repository.md) | Reconcile this context with the repository | M0 | — | planner | done |
| [T-002](T-002-licence-notice-and-repository-basics.md) | Licence, notice and repository basics | M0 | T-001 | executor | review |
| [T-003](T-003-continuous-integration.md) | Continuous integration | M0 | T-001 | executor | claimed |
| [T-004](T-004-spike-terminal-embedding-and-who-owns-the-pty.md) | Spike: terminal embedding and who owns the PTY | M0 | T-001 | planner | todo |
| [T-005](T-005-spike-what-each-harness-cli-allows.md) | Spike: what each harness CLI allows | M0 | T-001 | planner | todo |
| [T-006](T-006-core-process-and-interface.md) | Core process and interface | M0 | T-003 | executor | claimed |
| [T-007](T-007-data-model-and-storage.md) | Data model and storage | M0 | T-006 | executor | todo |
| [T-008](T-008-event-bus.md) | Event bus | M0 | T-007 | executor | todo |
| [T-009](T-009-performance-data-set-and-mock-mode.md) | Performance data set and mock mode | M0 | T-007 | executor | todo |
| [T-010](T-010-macos-app-skeleton.md) | macOS app skeleton | M0 | T-006, T-009 | executor | todo |
| [T-011](T-011-sessions-and-ptys-in-the-core.md) | Sessions and PTYs in the core | M1 | T-004, T-008 | executor | todo |
| [T-012](T-012-terminal-pane-on-macos.md) | Terminal pane on macOS | M1 | T-010, T-011 | executor | todo |
| [T-013](T-013-shell-layout-rails-and-the-four-panels.md) | Shell layout: rails and the four panels | M1 | T-010 | executor | todo |
| [T-014](T-014-projects-and-panel-1.md) | Projects and Panel 1 | M1 | T-013 | executor | todo |
| [T-015](T-015-panel-2-agents-and-terminals.md) | Panel 2: agents and terminals | M1 | T-013, T-011 | executor | todo |
| [T-016](T-016-pane-strip.md) | Pane strip | M1 | T-012, T-013 | executor | todo |
| [T-017](T-017-spawn-agent-and-new-terminal.md) | Spawn Agent and New Terminal | M1 | T-014, T-016 | executor | todo |
| [T-018](T-018-logging-that-cannot-leak.md) | Logging that cannot leak | M1 | T-006 | executor | todo |
| [T-019](T-019-commands-menus-and-shortcuts.md) | Commands, menus and shortcuts | M1 | T-013 | executor | todo |
| [T-020](T-020-panel-3-event-bus.md) | Panel 3: Event Bus | M2 | T-013, T-008 | executor | todo |
| [T-021](T-021-harness-status-through-hooks.md) | Harness status through hooks | M2 | T-005, T-011 | executor | todo |
| [T-022](T-022-approvals-in-the-core.md) | Approvals in the core | M2 | T-021 | executor | todo |
| [T-023](T-023-panel-4-approvals-and-rig-telemetry.md) | Panel 4: Approvals and rig telemetry | M2 | T-022, T-013 | executor | todo |
| [T-024](T-024-the-revised-graph.md) | The revised graph | M2 | T-021, T-016 | design | todo |
| [T-025](T-025-board.md) | Board | M2 | T-016, T-007 | executor | todo |
| [T-026](T-026-dispatch-from-a-card.md) | Dispatch from a card | M2 | T-025, T-017 | executor | todo |
| [T-027](T-027-router-prompt-bar.md) | Router prompt bar | M2 | T-016, T-025 | executor | todo |
| [T-028](T-028-command-palette.md) | Command palette | M2 | T-019 | executor | todo |
| [T-029](T-029-settings-and-notifications.md) | Settings and notifications | M2 | T-019 | executor | todo |
| [T-030](T-030-first-run-and-every-shell-state.md) | First run and every shell state | M2 | T-014, T-020, T-023, T-024, T-027 | executor | todo |
| [T-031](T-031-accessibility-and-performance-pass.md) | Accessibility and performance pass | M2 | T-030 | auditor | todo |
| [T-032](T-032-functions-and-providers.md) | Functions and providers | M3 | T-007, T-005 | executor | todo |
| [T-033](T-033-function-tools-for-agents.md) | Function tools for agents | M3 | T-032 | executor | todo |
| [T-034](T-034-credentials-and-what-leaves-the-machine.md) | Credentials and what leaves the machine | M3 | T-032 | executor | todo |
| [T-035](T-035-skills.md) | Skills | M3 | T-032 | executor | todo |
| [T-036](T-036-setup-check.md) | Setup check | M3 | T-005, T-010 | executor | todo |
| [T-037](T-037-packaging-signing-updates-and-homebrew.md) | Packaging, signing, updates and Homebrew | M3 | T-003 | executor | claimed |
| [T-038](T-038-approval-rules.md) | Approval rules | M3 | T-022, T-023 | executor | todo |
| [T-039](T-039-stop-everything.md) | Stop everything | M3 | T-021 | executor | todo |
| [T-040](T-040-fallback-and-choosing-a-function-from-a-card.md) | Fallback and choosing a function from a card | M3 | T-032, T-026 | executor | todo |
| [T-041](T-041-v1-release-check.md) | v1 release check | M3 | T-031, T-033, T-034, T-035, T-036, T-037, T-038, T-039, T-040 | auditor | todo |
| [T-042](T-042-a-worktree-for-every-agent.md) | A worktree for every agent | M4 | T-017 | executor | todo |
| [T-043](T-043-review-pane.md) | Review pane | M4 | T-042 | design | todo |
| [T-044](T-044-routing-plain-text-with-a-model.md) | Routing plain text with a model | M4 | T-027, T-047 | executor | todo |
| [T-045](T-045-merge-pull-request-and-cleanup.md) | Merge, pull request and cleanup | M4 | T-043 | executor | todo |
| [T-046](T-046-context-orchestration.md) | Context orchestration | M4 | T-040, T-042 | executor | todo |
| [T-047](T-047-lean-rig.md) | Lean rig | M4 | T-032 | executor | todo |
| [T-050](T-050-cost-and-budgets.md) | Cost and budgets | M5 | T-047 | executor | todo |
| [T-051](T-051-history-and-search.md) | History and search | M5 | T-011, T-034 | executor | todo |
| [T-052](T-052-resume.md) | Resume | M5 | T-051, T-046 | executor | todo |
| [T-053](T-053-conflict-warnings.md) | Conflict warnings | M5 | T-045 | executor | todo |
| [T-054](T-054-archive-a-project.md) | Archive a project | M5 | T-014 | executor | todo |
| [T-055](T-055-workspaces.md) | Workspaces | M5 | T-014, T-024 | design | todo |
| [T-061](T-061-windows-app.md) | Windows app | M6 | T-041 | planner | todo |
| [T-062](T-062-linux-app.md) | Linux app | M7 | T-041 | planner | todo |

Numbers are not continuous on purpose: gaps leave room for tasks added inside a milestone.
