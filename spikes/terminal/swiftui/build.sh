#!/bin/sh
# SPDX-License-Identifier: Apache-2.0
#
# Build GhosttyKit from a pinned Ghostty commit and the SwiftUI spike app.
# Everything lands in target/spikes/ (nothing is installed). Needs Xcode 27 with
# the Metal Toolchain (xcodebuild -downloadComponent MetalToolchain).
set -eu
here="$(cd "$(dirname "$0")" && pwd -P)"
root="$here/../../.."
out="$root/target/spikes"
ghostty_commit=de9e64492
zig_version=0.17.0
zig_sha=b607e9b9234790a008116ae5bdb71c6243b84b9fb42a53a9e70fde41c06c536a
zig="$root/target/tools/zig-aarch64-macos-$zig_version/zig"
src="$out/ghostty-src"
kit="$src/macos/GhosttyKit.xcframework/macos-arm64"

if [ ! -x "$zig" ]; then
  mkdir -p "$root/target/tools"
  curl -fsSL -o "$root/target/tools/zig.tar.xz" "https://ziglang.org/download/$zig_version/zig-aarch64-macos-$zig_version.tar.xz"
  echo "$zig_sha  $root/target/tools/zig.tar.xz" | shasum -a 256 -c -
  tar -xf "$root/target/tools/zig.tar.xz" -C "$root/target/tools" && rm "$root/target/tools/zig.tar.xz"
fi

if [ ! -f "$kit/libghostty-internal.a" ]; then
  [ -d "$src" ] || git clone -q --filter=blob:none https://github.com/ghostty-org/ghostty "$src"
  git -C "$src" checkout -q "$ghostty_commit"
  # Fetch dependencies with curl (Zig's own TLS client failed on the test machine),
  # then let Zig unpack them from local files, as Ghostty's fetch-zig-cache.sh does.
  deps="$out/zig-deps"; pkgs="$out/zig-cache/p"; mkdir -p "$deps" "$pkgs"
  while read -r u; do [ -n "$u" ] && { [ -s "$deps/$(basename "$u")" ] || curl -fsSL -o "$deps/$(basename "$u")" "$u"; }; done < "$src/deps/packages.txt"
  shim="$(mktemp -d)"; trap 'rm -rf "$shim"' EXIT
  echo 'pub fn build(_: *@import("std").Build) void {}' > "$shim/build.zig"
  awk '/^  "[^"]*": \{/ { k=$0; sub(/^  "/,"",k); sub(/".*/,"",k) } /^    "url": "/ { u=$0; sub(/^    "url": "/,"",u); sub(/",?[[:space:]]*$/,"",u); print k "\t" u }' "$src/deps/packages.json" > "$shim/index"
  { printf '.{\n.name = .fetch_shim,\n.version = "0.0.0",\n.fingerprint = 0x5d559c7454d9543b,\n.paths = .{""},\n.dependencies = .{\n'
    i=0; while read -r u; do [ -z "$u" ] && continue
      h=$(awk -F'\t' -v u="$u" '$2==u{print $1;exit}' "$shim/index")
      printf '.d%d = .{ .url = "file://%s", .hash = "%s" },\n' $i "$deps/$(basename "$u")" "$h"; i=$((i+1))
    done < "$src/deps/packages.txt"; printf '},\n}\n'; } > "$shim/build.zig.zon"
  (cd "$shim" && ZIG_GLOBAL_CACHE_DIR="$out/zig-cache" "$zig" build --fetch=needed --pkg-dir "$pkgs" --cache-dir "$shim/.zig-cache")
  (cd "$src" && ZIG_GLOBAL_CACHE_DIR="$out/zig-build-cache" "$zig" build --system "$pkgs" \
    -Doptimize=ReleaseFast -Demit-xcframework=true -Demit-macos-app=false -Dxcframework-target=native)
fi

(cd "$here/.." && cargo build -q --release)
mkdir -p "$out/swiftui"
swiftc -O -parse-as-library "$here/TalosGhosttySpike.swift" -o "$out/swiftui/TalosGhosttySpike" \
  -I "$kit/Headers" -L "$kit" -lghostty-internal -lc++ \
  -framework AppKit -framework SwiftUI -framework Metal -framework MetalKit -framework QuartzCore \
  -framework CoreText -framework CoreGraphics -framework Carbon -framework IOSurface -framework UniformTypeIdentifiers
echo "built $out/swiftui/TalosGhosttySpike"
