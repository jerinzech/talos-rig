// SPDX-License-Identifier: Apache-2.0
// T-004 spike: a Ghostty surface (GhosttyKit, upstream, unmodified) inside a
// SwiftUI window. The surface's command is talos-attach, so the shell lives in
// the core and survives this app quitting.
//
// Environment:
//   TALOS_ATTACH        path to talos-attach (required)
//   TALOS_SPIKE_SOCK    the core's socket (passed through to talos-attach)
//   TALOS_SPIKE_INPUT   text typed into the surface once it starts (optional)
//   TALOS_SPIKE_DUMP    write the visible screen text here after 3 s, then quit (optional)
//   TALOS_SPIKE_RESIZE  "W,H" in points: resize the window after 1 s, then type `stty size` (optional)

import AppKit
import GhosttyKit
import SwiftUI

final class Ghostty {
    static let shared = Ghostty()
    var app: ghostty_app_t!

    private init() {
        _ = ghostty_init(UInt(CommandLine.argc), CommandLine.unsafeArgv)
        let config = ghostty_config_new()!
        ghostty_config_finalize(config)
        let wakeup: ghostty_runtime_wakeup_cb = { _ in DispatchQueue.main.async { ghostty_app_tick(Ghostty.shared.app) } }
        let action: ghostty_runtime_action_cb = { _, _, _ in false }
        let readClipboard: ghostty_runtime_read_clipboard_cb = { _, _, _, _, _, _ in GHOSTTY_CLIPBOARD_READ_UNAVAILABLE }
        let confirmClipboard: ghostty_runtime_confirm_read_clipboard_cb = { _, _, _, _ in }
        let writeClipboard: ghostty_runtime_write_clipboard_cb = { _, _, _, _, _ in }
        // talos-attach ended (window closed or core gone): close the app; the core keeps running.
        let closeSurface: ghostty_runtime_close_surface_cb = { _, _ in DispatchQueue.main.async { NSApp.terminate(nil) } }
        var rt = ghostty_runtime_config_s(
            userdata: nil, supports_selection_clipboard: false, wakeup_cb: wakeup, action_cb: action,
            read_clipboard_cb: readClipboard, confirm_read_clipboard_cb: confirmClipboard,
            write_clipboard_cb: writeClipboard, close_surface_cb: closeSurface)
        app = ghostty_app_new(&rt, config)
    }
}

final class SurfaceView: NSView {
    var surface: ghostty_surface_t?

    override var acceptsFirstResponder: Bool { true }

    override func viewDidMoveToWindow() {
        super.viewDidMoveToWindow()
        guard window != nil, surface == nil else { return }
        let env = ProcessInfo.processInfo.environment
        var cfg = ghostty_surface_config_new()
        cfg.platform_tag = GHOSTTY_PLATFORM_MACOS
        cfg.platform = ghostty_platform_u(macos: ghostty_platform_macos_s(nsview: Unmanaged.passUnretained(self).toOpaque()))
        cfg.scale_factor = Double(window?.backingScaleFactor ?? 2)
        let command = strdup(env["TALOS_ATTACH"] ?? "/usr/bin/false")
        let input = env["TALOS_SPIKE_INPUT"].map { strdup($0) }
        cfg.command = UnsafePointer(command)
        cfg.initial_input = input.flatMap { UnsafePointer($0) }
        surface = ghostty_surface_new(Ghostty.shared.app, &cfg)
        updateSize()
        window?.makeFirstResponder(self)
        if let surface { ghostty_surface_set_focus(surface, true) }
        if let size = env["TALOS_SPIKE_RESIZE"]?.split(separator: ",").compactMap({ Double($0) }), size.count == 2 {
            DispatchQueue.main.asyncAfter(deadline: .now() + 1) {
                self.window?.setContentSize(NSSize(width: size[0], height: size[1]))
            }
            DispatchQueue.main.asyncAfter(deadline: .now() + 2) {
                guard let surface = self.surface else { return }
                let cmd = "stty size\r"
                ghostty_surface_text(surface, cmd, UInt(cmd.utf8.count))
            }
        }
        if let path = env["TALOS_SPIKE_DUMP"] {
            DispatchQueue.main.asyncAfter(deadline: .now() + 3) { self.dump(to: path); NSApp.terminate(nil) }
        }
    }

    override func setFrameSize(_ newSize: NSSize) {
        super.setFrameSize(newSize)
        updateSize()
    }

    override func viewDidChangeBackingProperties() {
        super.viewDidChangeBackingProperties()
        updateSize()
    }

    private func updateSize() {
        guard let surface, let window else { return }
        let scale = window.backingScaleFactor
        ghostty_surface_set_content_scale(surface, scale, scale)
        let px = convertToBacking(bounds.size)
        ghostty_surface_set_size(surface, UInt32(px.width), UInt32(px.height))
    }

    override func keyDown(with event: NSEvent) { key(event, GHOSTTY_ACTION_PRESS) }
    override func keyUp(with event: NSEvent) { key(event, GHOSTTY_ACTION_RELEASE) }

    private func key(_ event: NSEvent, _ action: ghostty_input_action_e) {
        guard let surface else { return }
        var k = ghostty_input_key_s()
        k.action = action
        k.keycode = UInt32(event.keyCode)
        k.mods = GHOSTTY_MODS_NONE
        k.consumed_mods = GHOSTTY_MODS_NONE
        k.composing = false
        let chars = action == GHOSTTY_ACTION_PRESS ? (event.characters ?? "") : ""
        // Ghostty encodes control characters itself; pass only printable text.
        let text = chars.unicodeScalars.allSatisfy { $0.value >= 0x20 && $0.value != 0x7f } ? chars : ""
        k.unshifted_codepoint = event.charactersIgnoringModifiers?.unicodeScalars.first?.value ?? 0
        text.withCString { p in
            k.text = text.isEmpty ? nil : p
            _ = ghostty_surface_key(surface, k)
        }
    }

    private func dump(to path: String) {
        guard let surface else { return }
        let tl = ghostty_point_s(tag: GHOSTTY_POINT_VIEWPORT, coord: GHOSTTY_POINT_COORD_TOP_LEFT, x: 0, y: 0)
        let br = ghostty_point_s(tag: GHOSTTY_POINT_VIEWPORT, coord: GHOSTTY_POINT_COORD_BOTTOM_RIGHT, x: 0, y: 0)
        var text = ghostty_text_s()
        guard ghostty_surface_read_text(surface, ghostty_selection_s(top_left: tl, bottom_right: br, rectangle: false), &text) else { return }
        let s = String(decoding: UnsafeRawBufferPointer(start: text.text, count: Int(text.text_len)), as: UTF8.self)
        ghostty_surface_free_text(surface, &text)
        try? s.write(toFile: path, atomically: true, encoding: .utf8)
    }
}

struct SurfaceRepresentable: NSViewRepresentable {
    func makeNSView(context: Context) -> SurfaceView { SurfaceView() }
    func updateNSView(_ nsView: SurfaceView, context: Context) {}
}

@main
struct TalosGhosttySpikeApp: App {
    init() { _ = Ghostty.shared }
    var body: some Scene {
        WindowGroup("Talos terminal spike") {
            SurfaceRepresentable().frame(minWidth: 480, minHeight: 300)
        }
    }
}
