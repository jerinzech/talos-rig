// SPDX-License-Identifier: Apache-2.0
//! The core: owns one PTY and its shell, outlives every window.
//! Keeps the last output so a client that attaches later sees the screen again.

use std::collections::VecDeque;
use std::fs::File;
use std::io::{Read, Write};
use std::os::fd::{FromRawFd, RawFd};
use std::os::unix::net::{UnixListener, UnixStream};
use std::os::unix::process::CommandExt;
use std::process::{Command, Stdio};
use std::sync::{Arc, Mutex};
use std::thread;

use talos_terminal_spike::*;

const REPLAY_BYTES: usize = 2 * 1024 * 1024;

struct Shared {
    replay: VecDeque<u8>,
    client: Option<UnixStream>,
}

fn main() {
    let sock = socket_path();
    let _ = std::fs::remove_file(&sock);
    let listener = UnixListener::bind(&sock).expect("bind socket");

    // The PTY the core owns.
    let (mut master, mut slave): (RawFd, RawFd) = (-1, -1);
    let mut ws = libc::winsize {
        ws_row: 24,
        ws_col: 80,
        ws_xpixel: 0,
        ws_ypixel: 0,
    };
    let rc = unsafe {
        libc::openpty(
            &mut master,
            &mut slave,
            std::ptr::null_mut(),
            std::ptr::null_mut(),
            &mut ws,
        )
    };
    assert_eq!(rc, 0, "openpty failed");

    let shell = std::env::var("TALOS_SPIKE_CMD").unwrap_or_else(|_| {
        let sh = std::env::var("SHELL").unwrap_or_else(|_| "/bin/sh".into());
        format!("exec {sh} -l")
    });
    let mut cmd = Command::new("/bin/sh");
    cmd.arg("-c").arg(&shell).env("TERM", "xterm-256color");
    unsafe {
        cmd.stdin(Stdio::from_raw_fd(libc::dup(slave)))
            .stdout(Stdio::from_raw_fd(libc::dup(slave)))
            .stderr(Stdio::from_raw_fd(libc::dup(slave)))
            .pre_exec(move || {
                if libc::setsid() < 0 || libc::ioctl(0, libc::TIOCSCTTY as _, 0) < 0 {
                    return Err(std::io::Error::last_os_error());
                }
                Ok(())
            });
    }
    let mut child = cmd.spawn().expect("spawn shell");
    unsafe { libc::close(slave) };
    let _ = std::fs::write(sock.with_extension("pid"), std::process::id().to_string());
    eprintln!(
        "talos-spike-core: shell pid {} on {}",
        child.id(),
        sock.display()
    );

    let shared = Arc::new(Mutex::new(Shared {
        replay: VecDeque::new(),
        client: None,
    }));

    // PTY -> replay buffer and the attached client.
    {
        let shared = shared.clone();
        let mut reader = unsafe { File::from_raw_fd(libc::dup(master)) };
        let sock = sock.clone();
        thread::spawn(move || {
            let mut buf = [0u8; 65536];
            loop {
                let n = match reader.read(&mut buf) {
                    Ok(0) | Err(_) => break,
                    Ok(n) => n,
                };
                let mut s = shared.lock().unwrap();
                s.replay.extend(&buf[..n]);
                let over = s.replay.len().saturating_sub(REPLAY_BYTES);
                s.replay.drain(..over);
                if let Some(c) = s.client.as_mut()
                    && write_frame(c, OUTPUT, &buf[..n]).is_err()
                {
                    s.client = None;
                }
            }
            // The shell ended: the session is over.
            let _ = std::fs::remove_file(&sock);
            let _ = std::fs::remove_file(sock.with_extension("pid"));
            std::process::exit(0);
        });
    }

    let writer = Arc::new(Mutex::new(unsafe { File::from_raw_fd(libc::dup(master)) }));
    for conn in listener.incoming() {
        let Ok(mut conn) = conn else { continue };
        let reader_conn = conn.try_clone().expect("clone");
        {
            // A new attach replaces the old one. Replay first, under the lock,
            // so no live output slips in between.
            let mut s = shared.lock().unwrap();
            let (a, b) = s.replay.as_slices();
            let mut all = Vec::with_capacity(a.len() + b.len() + 2);
            all.extend_from_slice(b"\x1bc"); // reset the fresh view, then redraw
            all.extend_from_slice(a);
            all.extend_from_slice(b);
            if write_frame(&mut conn, OUTPUT, &all).is_err() {
                continue;
            }
            s.client = Some(conn);
        }
        let writer = writer.clone();
        thread::spawn(move || client_loop(reader_conn, writer, master));
        if let Ok(Some(_)) = child.try_wait() {
            break;
        }
    }
}

fn client_loop(mut conn: UnixStream, writer: Arc<Mutex<File>>, master: RawFd) {
    while let Ok((kind, payload)) = read_frame(&mut conn) {
        match kind {
            INPUT => {
                let _ = writer.lock().unwrap().write_all(&payload);
            }
            RESIZE if payload.len() == 4 => {
                let cols = u16::from_be_bytes([payload[0], payload[1]]);
                let rows = u16::from_be_bytes([payload[2], payload[3]]);
                // TIOCSWINSZ on the master sends SIGWINCH to the shell's foreground job.
                let _ = set_tty_size(master, cols, rows);
            }
            _ => {}
        }
    }
}
