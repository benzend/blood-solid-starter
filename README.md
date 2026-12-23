# Blood + Solid starter

A web app template with a [Blood](https://github.com/anomalyco/blood) server and a SolidJS frontend.

> **For fun, not production.** Blood is early pre-alpha: updates break code, and its cryptography is unaudited.

So far this is the server and its todos API. There is no page yet. See [the plan](docs/plan.md) for what comes next.

## Run it

You need Blood 0.0.19, Postgres and, on macOS, Xcode Command Line Tools.

`docker compose up -d` starts a Postgres that fits the commands below. To use your own, change the URLs.

```sh
cd server
export DATABASE_URL=postgres://app:app@127.0.0.1:5432/app
export TEST_DATABASE_URL=$DATABASE_URL
blood test
blood run          # http://localhost:3000/api/todos
blood build -o server
```

The server creates and updates its tables when it starts. Each database test makes its own temporary database and drops it afterwards, so the `TEST_DATABASE_URL` user must be allowed to create databases.

| Variable | Default | |
|---|---|---|
| `DATABASE_URL` | none, required | |
| `HOST` | `127.0.0.1` | `0.0.0.0` to accept outside connections, as in a container |
| `PORT` | `3000` | |
| `STATIC_DIR` | `../web/dist` | The built frontend. Read once at startup |
| `LOG_FORMAT` | `text` | `json` writes one JSON object per line |

## API

| Route | Body | Answer |
|---|---|---|
| `GET /api/health` | | `ok`. Doesn't check the database |
| `GET /api/todos` | | `200` and a list of `{ id, title, done }` |
| `POST /api/todos` | `{ "title": "Buy milk" }` | `201` and the todo. Titles are 1 to 200 characters |
| `PATCH /api/todos/{id}` | `{ "done": true }` | `200` and the todo |
| `DELETE /api/todos/{id}` | | `204` |

There are no accounts yet, so everyone shares one list.

## How the server fits together

Each request passes through three layers, wired in `main.blood`:

1. **`Edge`** (`edge.blood`): request ID, cross-site request blocking, security headers, one log line.
2. **`SiteApp`** (`site.blood`): serves the built frontend from memory, gzipped. Unknown paths get `index.html`, so client-side routes work on refresh.
3. **`Api`** (`api.blood`): the JSON API under `/api`. Errors are `{ "message": "..." }`.

Routes that use the database run on 8 worker threads (`workers.blood`), through the same `Edge` and `Api`. Pages and the health check stay on the main thread, so a slow query doesn't hold them up.

`todos.blood` has the todo routes, `db.blood` the migrations and `config.blood` the settings. The tests run requests through all three layers without opening a socket.

## Know before you build on it

- **A crash stops the whole server.** An out-of-range index or an integer overflow in one request ends the process and drops every open connection. Run it under something that restarts it.
- **Up to 64 database requests can run or wait at once.** More than that get a `503`. Queries have no time limit, so 8 stuck ones hold up every other todo request.
- **Start one server at a time after adding a migration.** Blood's migrator takes no lock.
- **Malformed, oversized and overload answers** (400, 413, 503) don't go through `Edge`, so they aren't logged and don't carry its headers.
- **TLS:** put a proxy such as Caddy or kamal-proxy in front.

## License

Licensed under either of [Apache License, Version 2.0](LICENSE-APACHE) or [MIT license](LICENSE-MIT), at your option.
