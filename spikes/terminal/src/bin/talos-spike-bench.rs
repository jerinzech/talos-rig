// SPDX-License-Identifier: Apache-2.0
//! Measures the spike without a window: runs a client in a PTY, as a Ghostty
//! surface would, and checks latency, resize and reattach.
//!
//!   talos-spike-bench latency   one-byte round trips, direct PTY vs through the core
//!   talos-spike-bench resize    a resize of the client's PTY reaches the shell in the core
//!   talos-spike-bench reattach  the client quits, a new one attaches: same shell, same output

use std::fs::File;
use std::io::{Read, Write};
use std::os::fd::{FromRawFd, RawFd};
use std::os::unix::process::CommandExt;
use std::process::{Child, Command, Stdio};
use std::sync::mpsc;
use std::thread;
use std::time::{Duration, Instant};

use talos_terminal_spike::*;

struct Pty {
    child: Child,
    master: RawFd,
    writer: File,
    rx: mpsc::Receiver<Vec<u8>>,
}

fn spawn_in_pty(cmd: &mut Command, cols: u16, rows: u16) -> Pty {
    let (mut master, mut slave): (RawFd, RawFd) = (-1, -1);
    let mut ws = libc::winsize {
        ws_row: rows,
        ws_col: cols,
        ws_xpixel: 0,
        ws_ypixel: 0,
    };
    assert_eq!(0, unsafe {
        libc::openpty(
            &mut master,
            &mut slave,
            std::ptr::null_mut(),
            std::ptr::null_mut(),
            &mut ws,
        )
    });
    unsafe {
        cmd.stdin(Stdio::from_raw_fd(libc::dup(slave)))
            .stdout(Stdio::from_raw_fd(libc::dup(slave)))
            .stderr(Stdio::from_raw_fd(libc::dup(slave)))
            .pre_exec(|| {
                libc::setsid();
                libc::ioctl(0, libc::TIOCSCTTY as _, 0);
                Ok(())
            });
    }
    let child = cmd.spawn().expect("spawn");
    unsafe { libc::close(slave) };
    let mut reader = unsafe { File::from_raw_fd(libc::dup(master)) };
    let writer = unsafe { File::from_raw_fd(libc::dup(master)) };
    let (tx, rx) = mpsc::channel();
    thread::spawn(move || {
        let mut buf = [0u8; 65536];
        while let Ok(n) = reader.read(&mut buf) {
            if n == 0 || tx.send(buf[..n].to_vec()).is_err() {
                break;
            }
        }
    });
    Pty {
        child,
        master,
        writer,
        rx,
    }
}

impl Pty {
    /// Read until `needle` appears; return everything read.
    fn expect(&self, needle: &str, timeout: Duration) -> String {
        let end = Instant::now() + timeout;
        let mut seen = Vec::new();
        while Instant::now() < end {
            if let Ok(chunk) = self.rx.recv_timeout(Duration::from_millis(20)) {
                seen.extend(chunk);
                if String::from_utf8_lossy(&seen).contains(needle) {
                    return String::from_utf8_lossy(&seen).into_owned();
                }
            }
        }
        panic!(
            "timed out waiting for {needle:?}; got {:?}",
            String::from_utf8_lossy(&seen)
        );
    }
    fn drain(&self) {
        while self.rx.recv_timeout(Duration::from_millis(100)).is_ok() {}
    }
    fn send(&mut self, s: &str) {
        self.writer.write_all(s.as_bytes()).unwrap();
    }
}

fn bin(name: &str) -> std::path::PathBuf {
    std::env::current_exe().unwrap().with_file_name(name)
}

fn fresh_socket(tag: &str) -> std::path::PathBuf {
    let p = std::env::temp_dir().join(format!("talos-spike-{tag}-{}.sock", std::process::id()));
    let _ = std::fs::remove_file(&p);
    p
}

fn attach(sock: &std::path::Path, core_cmd: &str, cols: u16, rows: u16) -> Pty {
    let mut c = Command::new(bin("talos-attach"));
    c.env("TALOS_SPIKE_SOCK", sock)
        .env("TALOS_SPIKE_CMD", core_cmd);
    spawn_in_pty(&mut c, cols, rows)
}

fn round_trips(p: &mut Pty, n: usize) -> Vec<f64> {
    let mut out = Vec::with_capacity(n);
    for i in 0..n {
        let b = [b'a' + (i % 26) as u8];
        let t = Instant::now();
        p.writer.write_all(&b).unwrap();
        loop {
            let chunk = p.rx.recv_timeout(Duration::from_secs(2)).expect("echo");
            if chunk.contains(&b[0]) {
                break;
            }
        }
        out.push(t.elapsed().as_secs_f64() * 1000.0);
    }
    out.sort_by(|a, b| a.partial_cmp(b).unwrap());
    out
}

fn pct(v: &[f64], p: f64) -> f64 {
    v[((v.len() as f64 - 1.0) * p).round() as usize]
}

fn latency() {
    let n = 2000;
    // The echo program: raw mode, no kernel echo, cat writes each byte back.
    let echo = "stty raw -echo; echo READY; exec cat";

    let mut direct = spawn_in_pty(Command::new("/bin/sh").arg("-c").arg(echo), 80, 24);
    direct.expect("READY", Duration::from_secs(5));
    direct.drain();
    let d = round_trips(&mut direct, n);

    let sock = fresh_socket("latency");
    let mut via = attach(&sock, echo, 80, 24);
    via.expect("READY", Duration::from_secs(5));
    via.drain();
    let v = round_trips(&mut via, n);

    println!("latency, {n} one-byte round trips (ms)");
    println!(
        "  direct PTY       p50 {:.3}  p99 {:.3}  max {:.3}",
        pct(&d, 0.5),
        pct(&d, 0.99),
        pct(&d, 1.0)
    );
    println!(
        "  through the core p50 {:.3}  p99 {:.3}  max {:.3}",
        pct(&v, 0.5),
        pct(&v, 0.99),
        pct(&v, 1.0)
    );
    let _ = direct.child.kill();
    stop(via, &sock);
}

fn resize() {
    let sock = fresh_socket("resize");
    let mut p = attach(&sock, "exec /bin/sh", 80, 24);
    p.send("PS1='$ '; stty size\r");
    p.expect("24 80", Duration::from_secs(5));
    let t = Instant::now();
    set_tty_size(p.master, 132, 43).unwrap(); // what Ghostty does when its view resizes
    // Wait for the shell's PTY in the core to have the new size.
    loop {
        p.send("stty size\r");
        let out = p.expect("$ ", Duration::from_secs(2));
        if out.contains("43 132") {
            break;
        }
        assert!(
            t.elapsed() < Duration::from_secs(2),
            "resize did not arrive"
        );
    }
    println!(
        "resize: 80x24 -> 132x43 reached the shell in the core in {:.1} ms (includes one command round trip)",
        t.elapsed().as_secs_f64() * 1000.0
    );
    stop(p, &sock);
}

fn reattach() {
    let sock = fresh_socket("reattach");
    let mut first = attach(&sock, "exec /bin/sh", 80, 24);
    first.send("PS1='$ '; SPIKE_VAR=kept-$$; echo shell-pid-$$\r");
    let mut out = String::new();
    let pid = loop {
        out.push_str(&first.expect("shell-pid-", Duration::from_secs(5)));
        let found = out
            .match_indices("shell-pid-")
            .map(|(i, m)| {
                out[i + m.len()..]
                    .chars()
                    .take_while(|c| c.is_ascii_digit())
                    .collect::<String>()
            })
            .find(|d| !d.is_empty());
        if let Some(pid) = found {
            break pid;
        }
    };
    first.drain();
    // "Quit the window": the client and its PTY go away.
    unsafe { libc::kill(first.child.id() as i32, libc::SIGHUP) };
    let _ = first.child.wait();
    drop(first);
    thread::sleep(Duration::from_millis(300));

    let mut second = attach(&sock, "exec /bin/sh", 80, 24);
    let replay = second.expect(&format!("shell-pid-{pid}"), Duration::from_secs(5));
    assert!(replay.contains("shell-pid-"), "old output not replayed");
    second.send("echo now-$$ $SPIKE_VAR\r");
    second.expect(&format!("now-{pid} kept-{pid}"), Duration::from_secs(5));
    println!(
        "reattach: client quit and a new one attached; old output replayed; same shell (pid {pid}) with its state"
    );
    stop(second, &sock);
}

fn stop(mut p: Pty, sock: &std::path::Path) {
    p.send("\x04");
    let _ = p.child.kill();
    // End the core and its shell.
    let pidfile = sock.with_extension("pid");
    if let Some(pid) = std::fs::read_to_string(&pidfile)
        .ok()
        .and_then(|s| s.trim().parse::<i32>().ok())
    {
        unsafe { libc::kill(pid, libc::SIGTERM) };
    }
    let _ = std::fs::remove_file(&pidfile);
    let _ = std::fs::remove_file(sock);
}

fn main() {
    match std::env::args().nth(1).as_deref() {
        Some("latency") => latency(),
        Some("resize") => resize(),
        Some("reattach") => reattach(),
        _ => {
            reattach();
            resize();
            latency();
        }
    }
}
