# Talos

Talos is one desktop window for running many AI coding agents at once, across several code projects, without losing track of them. It answers one question: which of my agents needs me, and where is it?

It brings together a harness multiplexer (Claude Code, Codex CLI, agy, `rig-local` and other coding-agent CLIs across repositories and Git worktrees), an orchestrator of orchestrators (one per project, reached from one prompt bar), and real Ghostty terminals side by side in one strip of panes. One Rust core (`talos-rig-core`), one native app per platform, macOS first.

## State

Early scaffolding. Almost everything is still to be built. The plan is in [`docs/ROADMAP.md`](docs/ROADMAP.md) and the work in [`docs/tasks/`](docs/tasks/README.md). The product is described in [`docs/PRODUCT.md`](docs/PRODUCT.md).

## Build

Needs a stable Rust toolchain; the macOS app needs Xcode 27 on macOS 26 or later.

```sh
cargo build --workspace
cargo test --workspace
cargo fmt --all --check
cargo clippy --workspace --all-targets -- -D warnings

xcodebuild -project apps/TalosMac/TalosMac.xcodeproj -scheme TalosMac -configuration Debug -derivedDataPath target/xcode build
open target/xcode/Build/Products/Debug/TalosMac.app
```

The design prototype opens in a browser from `design/prototype/index.html`; see [`design/README.md`](design/README.md).

## Issues and feature requests

Use [GitHub Issues](https://github.com/jerinzech/talos-rig/issues).

## Contributing with agents

Coding agents start at [`AGENTS.md`](AGENTS.md).

## Licence

Apache License 2.0; see [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE). The licence grants no trademark rights: the names "talos" and "talos-rig" are not licensed for reuse.
