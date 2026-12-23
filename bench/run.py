#!/usr/bin/env python3
"""Compares this server's speed with the Rust one from rust-solid-starter.

    make bench RUST=../rust-solid-starter

Both run on this computer with release builds, the same built page, JSON logs thrown away, and a
new database each on the same Postgres, dropped afterwards. They take turns every few seconds, so
anything else the computer is doing slows both. It needs `blood`, `cargo` and `psql`.
"""
import argparse, http.client, json, os, platform, re, signal, socket, statistics, subprocess, sys, tempfile, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
PASSWORD = "correct horse"
NOTES = """# Blood and Rust, compared

Written by `make bench`. This compares two templates, not two languages:

- **The page's files:** Blood keeps them in memory. The Rust server reads them from disk for each request.
- **The database:** both have 10 connections. Blood runs at most 8 database requests at once.
- **Passwords:** both use Argon2id with the same settings.
- **"Faster"** names a winner only when its slowest round beat the other's fastest.

"""

# Name, connections, status, method, path, who sends it, body.
def scenarios(script, size):
    todo = '{"title":"Benchmark {n}"}'
    account = '{"email":"load-{n}@example.test","password":"%s"}' % PASSWORD
    return [
        ("Unknown API path (no database)", 1, 404, "GET", "/api/nope", None, None),
        ("Unknown API path (no database)", 32, 404, "GET", "/api/nope", None, None),
        (f"The page's script, {size / 1000:.0f} KB", 32, 200, "GET", script, None, None),
        ("List 10 todos", 1, 200, "GET", "/api/todos", "reader", None),
        ("List 10 todos", 32, 200, "GET", "/api/todos", "reader", None),
        ("Add a todo", 32, 201, "POST", "/api/todos", "writer", todo),
        ("Sign up (hashes a password)", 8, 201, "POST", "/api/auth/signup", None, account),
    ]


def sh(*command, cwd=None, env=None):
    done = subprocess.run(command, cwd=cwd, env=env, capture_output=True, text=True)
    if done.returncode:
        sys.exit(f"{' '.join(map(str, command))} failed:\n{done.stdout[-3000:]}{done.stderr[-3000:]}")
    return done.stdout.strip()


def cpu_seconds(pid):
    """Processor time the process has used, over all its threads."""
    stat = Path(f"/proc/{pid}/stat")
    if stat.exists():
        fields = stat.read_text().rsplit(")", 1)[1].split()
        return (int(fields[11]) + int(fields[12])) / os.sysconf("SC_CLK_TCK")
    total = 0.0
    for part in sh("ps", "-o", "time=", "-p", str(pid)).split(":"):
        total = total * 60 + float(part)
    return total


def memory_mb(pid):
    return int(sh("ps", "-o", "rss=", "-p", str(pid))) / 1024


class Server:
    def __init__(self, name, binary, database_url, static_dir):
        self.name, self.binary = name, binary
        with socket.socket() as s:
            s.bind(("127.0.0.1", 0))
            self.port = s.getsockname()[1]
        env = {
            "PATH": os.environ["PATH"], "HOME": os.environ["HOME"], "DATABASE_URL": database_url,
            "PORT": str(self.port), "STATIC_DIR": str(static_dir), "LOG_FORMAT": "json",
            "APP_URL": "http://localhost:3000",
        }
        # An empty folder, so the Rust server finds no .env file.
        self.folder = tempfile.TemporaryDirectory()
        started = time.time()
        self.process = subprocess.Popen(
            [binary], env=env, cwd=self.folder.name, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            self.prepare(started)
        except BaseException:
            self.stop()
            raise

    def prepare(self, started):
        """Waits for the server to answer, then makes the accounts and todos the test uses."""
        while True:
            try:
                if self.call("GET", "/api/health")[0] == 200:
                    break
            except OSError:
                pass
            if self.process.poll() is not None or time.time() - started > 20:
                sys.exit(f"the {self.name} server didn't start")
            time.sleep(0.005)
        self.idle_mb = memory_mb(self.process.pid)
        self.cookies = {None: ""}
        for who in ("reader", "writer"):
            body = json.dumps({"email": f"{who}@example.test", "password": PASSWORD})
            status, headers, _ = self.call("POST", "/api/auth/signup", body)
            if status != 201:
                sys.exit(f"{self.name} answered a sign-up with {status}")
            self.cookies[who] = headers["set-cookie"].split(";")[0]
        for n in range(10):
            assert self.call("POST", "/api/todos", f'{{"title":"Todo number {n}"}}', "reader")[0] == 201

    def call(self, method, path, body=None, who=None):
        connection = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)
        headers = {"Content-Type": "application/json"} if body else {}
        if who:
            headers["Cookie"] = self.cookies[who]
        connection.request(method, path, body, headers)
        answer = connection.getresponse()
        return answer.status, {k.lower(): v for k, v in answer.getheaders()}, answer.read()

    def load(self, loader, scenario, seconds):
        _, connections, status, method, path, who, body = scenario
        before = cpu_seconds(self.process.pid)
        out = sh(loader, str(self.port), str(connections), str(seconds), str(status), method, path,
                 self.cookies[who], body or "")
        result = json.loads(out)
        result["cpu_us"] = (cpu_seconds(self.process.pid) - before) * 1e6 / max(result["ok"], 1)
        return result

    def stop(self):
        self.process.send_signal(signal.SIGTERM)
        try:
            self.process.wait(10)
        except subprocess.TimeoutExpired:
            self.process.kill()
        self.folder.cleanup()


def short(value):
    return f"{value:,.0f}" if value >= 100 else f"{value:.1f}"


def main():
    options = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    options.add_argument("--rust", default=str(ROOT.parent / "rust-solid-starter"), help="the rust-solid-starter folder")
    options.add_argument("--rounds", type=int, default=5)
    options.add_argument("--seconds", type=float, default=1.5, help="for each measurement")
    options.add_argument("--out", help="also write the results to this file")
    options = options.parse_args()
    rust = Path(options.rust).resolve()
    if not (rust / "server/Cargo.toml").exists():
        sys.exit(f"no Rust server in {rust}. Pass RUST=path/to/rust-solid-starter")
    admin = os.environ.get("TEST_DATABASE_URL", "postgres://app:app@127.0.0.1:5432/app")
    build = HERE / "build"
    build.mkdir(exist_ok=True)

    print("Building both servers", file=sys.stderr)
    dist = ROOT / "web/dist"
    if not dist.exists():
        sh("pnpm", "build", cwd=ROOT / "web")
    sh("blood", "build", "-o", str(build / "blood-server"), cwd=ROOT / "server")
    env = {**os.environ, "CARGO_TARGET_DIR": str(build / "rust"), "SQLX_OFFLINE": "true"}
    sh("cargo", "build", "--release", "--locked", cwd=rust / "server", env=env)
    loader = build / "load"
    # From the Rust folder, to use the compiler version it pins.
    sh("rustc", "--edition=2024", "-O", "-o", str(loader), str(HERE / "load.rs"), cwd=rust)
    binaries = {"Blood": build / "blood-server", "Rust": build / "rust/release/server"}

    databases = {name: f"bench_{name.lower()}_{os.getpid()}" for name in binaries}
    script = next((dist / "assets").glob("*.js"))
    servers, made, results = {}, [], {}
    try:
        for name, binary in binaries.items():
            sh("psql", admin, "-qc", f"CREATE DATABASE {databases[name]}")
            made.append(name)
            servers[name] = Server(name, binary, re.sub(r"/[^/?]+(\?|$)", rf"/{databases[name]}\1", admin), dist)
        todo = scenarios(f"/assets/{script.name}", script.stat().st_size)
        for scenario in todo:
            for name in servers:  # Warm up, unmeasured.
                servers[name].load(loader, scenario, 0.3)
        for turn in range(options.rounds):
            print(f"Round {turn + 1} of {options.rounds}", file=sys.stderr)
            for scenario in todo:
                # Swap who goes first each round.
                for name in list(servers)[:: 1 if turn % 2 == 0 else -1]:
                    results.setdefault((scenario[0], scenario[1], name), []).append(
                        servers[name].load(loader, scenario, options.seconds))
        memory = {name: (s.idle_mb, memory_mb(s.process.pid)) for name, s in servers.items()}
    finally:
        for server in servers.values():
            server.stop()
        for name in made:
            sh("psql", admin, "-qc", f"DROP DATABASE {databases[name]} WITH (FORCE)")

    middle = lambda key, field: statistics.median(run[field] for run in results[key])
    lines = [
        "| Request | At once | Blood per second | Rust per second | Faster | Blood wait, middle / slowest 1% | Rust wait, middle / slowest 1% | Blood CPU each | Rust CPU each |",
        "|---|---|---|---|---|---|---|---|---|",
    ]
    spread, failures = [], []
    for scenario in todo:
        row = {name: (scenario[0], scenario[1], name) for name in servers}
        speed = {name: middle(key, "per_second") for name, key in row.items()}
        ratio = speed["Blood"] / speed["Rust"] if speed["Rust"] else 0
        # Call it even unless every Blood run beat every Rust run, or the other way round.
        runs = {name: [r["per_second"] for r in results[key]] for name, key in row.items()}
        if min(runs["Blood"]) > max(runs["Rust"]):
            verdict = f"Blood, {ratio:.1f}x"
        elif min(runs["Rust"]) > max(runs["Blood"]):
            verdict = f"Rust, {1 / ratio:.1f}x"
        else:
            verdict = "Too close to call"
        ms = lambda name: f"{middle(row[name], 'p50_us') / 1000:.2f} / {middle(row[name], 'p99_us') / 1000:.2f} ms"
        lines.append(
            f"| {scenario[0]} | {scenario[1]} | {short(speed['Blood'])} | {short(speed['Rust'])} | {verdict} "
            f"| {ms('Blood')} | {ms('Rust')} | {short(middle(row['Blood'], 'cpu_us'))} µs | {short(middle(row['Rust'], 'cpu_us'))} µs |")
        for name, key in row.items():
            spread.append(f"{name}, {scenario[0]}, {scenario[1]}: " + " ".join(short(r) for r in runs[name]))
            bad = sum(r["failed"] for r in results[key])
            if bad:
                failures.append(f"{name} failed {bad:,} of {bad + sum(r['ok'] for r in results[key]):,} requests: {scenario[0]}, {scenario[1]} connections.")
    lines += ["", "| | Blood | Rust |", "|---|---|---|"]
    lines.append("| Memory at rest | " + " | ".join(f"{memory[n][0]:.0f} MB" for n in servers) + " |")
    lines.append("| Memory after the test | " + " | ".join(f"{memory[n][1]:.0f} MB" for n in servers) + " |")
    lines.append("| Program size | " + " | ".join(f"{binaries[n].stat().st_size / 1e6:.1f} MB" for n in servers) + " |")
    lines += ["", *(failures or ["No request failed."])]
    chip = sh("sysctl", "-n", "machdep.cpu.brand_string") if platform.system() == "Darwin" else platform.machine()
    commit = lambda folder: sh("git", "rev-parse", "--short", "HEAD", cwd=folder)
    lines += ["", f"{time.strftime('%Y-%m-%d')}, {chip}, {platform.system()}, {os.cpu_count()} cores, load {os.getloadavg()[0]:.0f} at the end. "
              f"Middle of {options.rounds} rounds of {options.seconds:g} seconds. Blood server {commit(ROOT)}, Rust server {commit(rust)}."]
    text = NOTES + "\n".join(lines) + "\n"
    print(text)
    print("Every round, per second:", *spread, sep="\n  ", file=sys.stderr)
    if options.out:
        Path(options.out).write_text(text)


if __name__ == "__main__":
    main()
