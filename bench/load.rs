// A small HTTP load generator with no dependencies: `rustc -O load.rs`.
// Usage: load PORT CONNECTIONS SECONDS STATUS METHOD PATH [COOKIE [BODY]]
//
// Each connection sends a request, waits for the whole answer, then sends the next. `{n}` in BODY
// becomes a number no other request in the run has. Prints one line of JSON.
use std::io::{Read, Write};
use std::net::TcpStream;
use std::sync::atomic::{AtomicU64, Ordering::Relaxed};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

static NEXT: AtomicU64 = AtomicU64::new(0);

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let connections: usize = args[1].parse().unwrap();
    let length = Duration::from_secs_f64(args[2].parse().unwrap());
    let now = SystemTime::now().duration_since(UNIX_EPOCH).unwrap();
    NEXT.store(now.as_micros() as u64, Relaxed);

    let start = Instant::now();
    let results: Vec<(Vec<u32>, u64)> = std::thread::scope(|scope| {
        let runs: Vec<_> = (0..connections).map(|_| scope.spawn(|| run(&args, start + length))).collect();
        runs.into_iter().map(|run| run.join().unwrap()).collect()
    });
    let seconds = start.elapsed().as_secs_f64();

    let failed: u64 = results.iter().map(|r| r.1).sum();
    let mut times: Vec<u32> = results.into_iter().flat_map(|r| r.0).collect();
    times.sort_unstable();
    let at = |share: f64| times.get((times.len() as f64 * share) as usize).copied().unwrap_or(0);
    println!(
        "{{\"ok\":{},\"failed\":{failed},\"per_second\":{:.1},\"p50_us\":{},\"p99_us\":{}}}",
        times.len(), times.len() as f64 / seconds, at(0.5), at(0.99),
    );
}

/// Sends requests until `end`. Returns the microseconds each good answer took, and how many failed.
fn run(args: &[String], end: Instant) -> (Vec<u32>, u64) {
    let (status, method, path) = (format!("HTTP/1.1 {} ", args[3]), &args[4], &args[5]);
    let cookie = args.get(6).map(String::as_str).unwrap_or("");
    let template = args.get(7).map(String::as_str).unwrap_or("");
    let (mut times, mut failed) = (Vec::new(), 0);
    let (mut stream, mut buffer) = (None, Vec::with_capacity(64 * 1024));
    while Instant::now() < end {
        let body = template.replace("{n}", &NEXT.fetch_add(1, Relaxed).to_string());
        let mut request = format!("{method} {path} HTTP/1.1\r\nHost: localhost\r\n");
        if !cookie.is_empty() { request += &format!("Cookie: {cookie}\r\n"); }
        if !body.is_empty() {
            request += &format!("Content-Type: application/json\r\nContent-Length: {}\r\n", body.len());
        }
        request += "\r\n";
        request += &body;

        let sent = Instant::now();
        let answer = (|| {
            if stream.is_none() { stream = Some(connect(&args[0])?); }
            exchange(stream.as_mut()?, request.as_bytes(), &mut buffer)
        })();
        match answer {
            Some(keep) => {
                if buffer.starts_with(status.as_bytes()) {
                    times.push(sent.elapsed().as_micros() as u32);
                } else {
                    failed += 1;
                }
                if !keep { stream = None; }
            }
            None => {
                failed += 1;
                stream = None;
            }
        }
    }
    (times, failed)
}

fn connect(port: &str) -> Option<TcpStream> {
    let stream = TcpStream::connect(format!("127.0.0.1:{port}")).ok()?;
    stream.set_nodelay(true).ok()?;
    stream.set_read_timeout(Some(Duration::from_secs(15))).ok()?;
    Some(stream)
}

/// Sends one request and reads the whole answer into `buffer`. Returns whether the connection can
/// be used again, or `None` when it broke.
fn exchange(stream: &mut TcpStream, request: &[u8], buffer: &mut Vec<u8>) -> Option<bool> {
    stream.write_all(request).ok()?;
    buffer.clear();
    let mut chunk = [0u8; 64 * 1024];
    let mut total = None;
    let mut keep = true;
    while total.is_none_or(|total| buffer.len() < total) {
        let read = stream.read(&mut chunk).ok()?;
        if read == 0 { return None; }
        buffer.extend_from_slice(&chunk[..read]);
        if total.is_none() {
            if let Some(end) = buffer.windows(4).position(|w| w == b"\r\n\r\n") {
                let head = String::from_utf8_lossy(&buffer[..end]).to_lowercase();
                let header = |name: &str| head.lines().find_map(|line| line.strip_prefix(name)).map(str::trim);
                keep = header("connection:") != Some("close");
                let length = header("content-length:").and_then(|v| v.parse::<usize>().ok());
                // Without a length only an answer that never has a body can be read.
                if length.is_none() && !head.starts_with("http/1.1 204") { return None; }
                total = Some(end + 4 + length.unwrap_or(0));
            }
        }
    }
    Some(keep)
}
