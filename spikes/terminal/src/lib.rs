// SPDX-License-Identifier: Apache-2.0
//! T-004 spike: a background "core" owns the PTY; any number of short-lived
//! attach clients (run by a Ghostty surface) relay bytes to it.
//!
//! Wire format, both directions: 1 byte kind, 4 bytes big-endian length, payload.

use std::io::{self, Read, Write};
use std::path::PathBuf;

pub const OUTPUT: u8 = 1; // core -> client: terminal bytes
pub const INPUT: u8 = 2; // client -> core: keyboard bytes
pub const RESIZE: u8 = 3; // client -> core: cols u16, rows u16 (big-endian)

pub fn socket_path() -> PathBuf {
    if let Some(p) = std::env::var_os("TALOS_SPIKE_SOCK") {
        return PathBuf::from(p);
    }
    std::env::temp_dir().join("talos-terminal-spike.sock")
}

pub fn write_frame(w: &mut impl Write, kind: u8, payload: &[u8]) -> io::Result<()> {
    let mut buf = Vec::with_capacity(5 + payload.len());
    buf.push(kind);
    buf.extend_from_slice(&(payload.len() as u32).to_be_bytes());
    buf.extend_from_slice(payload);
    w.write_all(&buf)
}

pub fn read_frame(r: &mut impl Read) -> io::Result<(u8, Vec<u8>)> {
    let mut head = [0u8; 5];
    r.read_exact(&mut head)?;
    let len = u32::from_be_bytes([head[1], head[2], head[3], head[4]]) as usize;
    if len > 16 * 1024 * 1024 {
        return Err(io::Error::new(
            io::ErrorKind::InvalidData,
            "frame too large",
        ));
    }
    let mut payload = vec![0u8; len];
    r.read_exact(&mut payload)?;
    Ok((head[0], payload))
}

pub fn resize_payload(cols: u16, rows: u16) -> [u8; 4] {
    let c = cols.to_be_bytes();
    let r = rows.to_be_bytes();
    [c[0], c[1], r[0], r[1]]
}

/// Size of the terminal on `fd`, as (cols, rows).
pub fn tty_size(fd: i32) -> Option<(u16, u16)> {
    let mut ws: libc::winsize = unsafe { std::mem::zeroed() };
    let rc = unsafe { libc::ioctl(fd, libc::TIOCGWINSZ, &mut ws) };
    (rc == 0 && ws.ws_col > 0).then_some((ws.ws_col, ws.ws_row))
}

pub fn set_tty_size(fd: i32, cols: u16, rows: u16) -> io::Result<()> {
    let ws = libc::winsize {
        ws_row: rows,
        ws_col: cols,
        ws_xpixel: 0,
        ws_ypixel: 0,
    };
    if unsafe { libc::ioctl(fd, libc::TIOCSWINSZ, &ws) } != 0 {
        return Err(io::Error::last_os_error());
    }
    Ok(())
}
