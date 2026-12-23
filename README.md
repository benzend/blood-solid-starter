# Blood + Solid starter

A web app template with a [Blood](https://github.com/anomalyco/blood) server and a SolidJS frontend.

> **For fun, not production.** Blood is early pre-alpha: updates break code, and its cryptography is unaudited.

So far this is the server only. See [the plan](docs/plan.md) for what comes next.

## Run it

You need Blood 0.0.19 and, on macOS, Xcode Command Line Tools.

```sh
cd server
blood test
blood run          # http://localhost:3000/api/health
blood build -o server
```

| Variable | Default | |
|---|---|---|
| `HOST` | `127.0.0.1` | `0.0.0.0` to accept outside connections, as in a container |
| `PORT` | `3000` | |
| `STATIC_DIR` | `../web/dist` | The built frontend. Read once at startup |
| `LOG_FORMAT` | `text` | `json` writes one JSON object per line |

## How the server fits together

Each request passes through three layers, wired in `main.blood`:

1. **`Edge`** (`edge.blood`): request ID, cross-site request blocking, security headers, one log line.
2. **`SiteApp`** (`site.blood`): serves the built frontend from memory, gzipped. Unknown paths get `index.html`, so client-side routes work on refresh.
3. **`Api`** (`api.blood`): the JSON API under `/api`. Errors are `{ "message": "..." }`.

`config.blood` reads the settings. `server_tests.blood` runs requests through all three layers without opening a socket.

## Know before you build on it

- **A crash stops the whole server.** An out-of-range index or an integer overflow in one request ends the process and drops every open connection. Run it under something that restarts it.
- **Requests are handled one at a time** on a single thread, so a slow handler holds up the rest.
- **Malformed and oversized requests** (400, 413) are refused before they reach `Edge`, so they aren't logged and don't carry its headers.
- **TLS:** put a proxy such as Caddy or kamal-proxy in front.

## License

Licensed under either of [Apache License, Version 2.0](LICENSE-APACHE) or [MIT license](LICENSE-MIT), at your option.
