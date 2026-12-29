// SPDX-License-Identifier: Apache-2.0
//! The attach client. A Ghostty surface runs this as its command, so Ghostty's
//! own PTY hosts only this relay while the real shell lives in the core.
//! Starts the core if it is not running. Ends when the window closes; the core
//! and its shell keep running.

use std::io::{Read, Write};
use std::os::unix::net::UnixStream;
use std::os::unix::process::CommandExt;
use std::process::{Command, Stdio};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::Duration;

use signal_hook::consts::SIGWINCH;
use signal_hook::iterator::Signals;
use talos_terminal_spike::*;

#[allow(
    clippy::zombie_processes,
    reason = "the core is detached on purpose and outlives this client"
)]
fn connect() -> UnixStream {
    let sock = socket_path();
    if let Ok(s) = UnixStream::connect(&sock) {
        return s;
    }
    // Start the core in its own session so it survives this process and the window.
    let core = std::env::current_exe()
        .unwrap()
        .with_file_name("talos-spike-core");
    let log = std::fs::File::create(std::env::temp_dir().join("talos-terminal-spike.log")).unwrap();
    unsafe {
        Command::new(core)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(log)
            .pre_exec(|| {
                libc::setsid();
                Ok(())
            })
            .spawn()
            .expect("start core");
    }
    for _ in 0..100 {
        if let Ok(s) = UnixStream::connect(&sock) {
            return s;
        }
        thread::sleep(Duration::from_millis(20));
    }
    panic!("core did not start");
}

struct RawMode(Option<libc::termios>);
impl RawMode {
    fn enter() -> Self {
        let mut t: libc::termios = unsafe { std::mem::zeroed() };
        if unsafe { libc::tcgetattr(0, &mut t) } != 0 {
            return RawMode(None);
        }
        let saved = t;
        unsafe {
            libc::cfmakeraw(&mut t);
            libc::tcsetattr(0, libc::TCSANOW, &t);
        }
        RawMode(Some(saved))
    }
}
impl Drop for RawMode {
    fn drop(&mut self) {
        if let Some(t) = self.0 {
            unsafe { libc::tcsetattr(0, libc::TCSANOW, &t) };
        }
    }
}

fn main() {
    let conn = connect();
    let _raw = RawMode::enter();
    let out = Arc::new(Mutex::new(conn.try_clone().unwrap()));

    let send_size = {
        let out = out.clone();
        move || {
            if let Some((c, r)) = tty_size(0) {
                let _ = write_frame(&mut *out.lock().unwrap(), RESIZE, &resize_payload(c, r));
            }
        }
    };
    send_size();
    {
        let send_size = send_size.clone();
        let mut signals = Signals::new([SIGWINCH]).unwrap();
        thread::spawn(move || {
            for _ in signals.forever() {
                send_size();
            }
        });
    }
    {
        let out = out.clone();
        thread::spawn(move || {
            let mut stdin = std::io::stdin().lock();
            let mut buf = [0u8; 4096];
            loop {
                match stdin.read(&mut buf) {
                    Ok(0) | Err(_) => std::process::exit(0),
                    Ok(n) => {
                        if write_frame(&mut *out.lock().unwrap(), INPUT, &buf[..n]).is_err() {
                            std::process::exit(0);
                        }
                    }
                }
            }
        });
    }
    let mut conn = conn;
    let mut stdout = std::io::stdout().lock();
    while let Ok((kind, payload)) = read_frame(&mut conn) {
        if kind == OUTPUT
            && stdout
                .write_all(&payload)
                .and_then(|_| stdout.flush())
                .is_err()
        {
            break;
        }
    }
}
