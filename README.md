# Blood + Solid starter

[![CI](https://github.com/benzend/blood-solid-starter/actions/workflows/ci.yml/badge.svg)](https://github.com/benzend/blood-solid-starter/actions/workflows/ci.yml)

A web app template with a [Blood](https://github.com/anomalyco/blood) server and a SolidJS frontend.

![The todo page: a test tube part filled with blood, and a list with the finished todos painted out in red](docs/page.png)

> **Not for production.** Blood is early pre-alpha: updates break code, and its cryptography is unaudited.

It's a working todo app with accounts: sign up, add a todo, tick it off, and a drop falls into the vial.

## Run it

With only Docker, this builds and runs everything on http://localhost:3000:

```sh
docker compose --profile app up --build
```

To work on it, you need Blood 0.0.19, Node 24, pnpm, Postgres and, on macOS, Xcode Command Line Tools.

```sh
make setup
make db       # Postgres in Docker. Or set DATABASE_URL to your own
make dev      # http://localhost:5173, with hot reload
```

`make start` builds everything and runs the finished app on http://localhost:3000. `make test` and `make check` cover both halves, and `make` lists the rest.

The server creates and updates its tables when it starts. Each database test makes its own temporary database and drops it afterwards, so the `TEST_DATABASE_URL` user (by default the same as `DATABASE_URL`) must be allowed to create databases.

| Variable | Default | |
|---|---|---|
| `DATABASE_URL` | none, required | `make` fills in the one from `compose.yaml` |
| `APP_URL` | `http://localhost:3000` | Where people open the app. With `https://`, session cookies are sent only over https |
| `HOST` | `127.0.0.1` | `0.0.0.0` to accept outside connections, as in a container |
| `PORT` | `3000` | |
| `STATIC_DIR` | `../web/dist` | The built frontend. Read once at startup |
| `LOG_FORMAT` | `text` | `json` writes one JSON object per line |

## Docker and CI

`Dockerfile` builds one image with the server and the page, with no shell or package manager, and it doesn't run as root. Give it a `DATABASE_URL`, and an `APP_URL` if people reach it over https. CI builds it for x86-64; it should build on 64-bit ARM too, but that hasn't been tried. `server health` is its health check.

CI (`.github/workflows/ci.yml`) runs on every pull request and on `main`. It tests both halves, then builds the image, starts it with Postgres, and signs up and saves a todo with `scripts/smoke-test.sh`.

To move to a new Blood version, change it in `server/package.blood` and in `scripts/install-blood.sh`, with its checksums.

## Speed

`make bench RUST=../rust-solid-starter` races this server against the Rust one it's modelled on, with the same requests, page and Postgres. It needs `cargo`, `psql` and a copy of the Rust template, and takes about two minutes once built. The latest results are in [bench/RESULTS.md](bench/RESULTS.md).

## API

| Route | Body | Answer |
|---|---|---|
| `GET /api/health` | | `ok`. Doesn't check the database |
| `POST /api/auth/signup` | `{ "email": "...", "password": "..." }` | `201`, `{ id, email }` and a session cookie. Passwords are 8 to 128 characters |
| `POST /api/auth/login` | the same | `200`, `{ id, email }` and a session cookie. `429` after 10 wrong tries for an email in 15 minutes |
| `POST /api/auth/logout` | | `204` |
| `GET /api/auth/me` | | `200` and `{ id, email }`, or `401`. Keeps the session going for another 30 days |
| `GET /api/todos` | | `200` and a list of `{ id, title, done }` |
| `POST /api/todos` | `{ "title": "Buy milk" }` | `201` and the todo. Titles are 1 to 200 characters |
| `PATCH /api/todos/{id}` | `{ "done": true }` | `200` and the todo |
| `DELETE /api/todos/{id}` | | `204` |

The todo routes answer `401` without a session, and only ever touch your own todos.

## How the server fits together

Each request passes through three layers, wired in `main.blood`:

1. **`Edge`** (`edge.blood`): request ID, cross-site request blocking, security headers, one log line.
2. **`SiteApp`** (`site.blood`): serves the built frontend from memory, gzipped. Unknown paths get `index.html`, so client-side routes work on refresh.
3. **`Api`** (`api.blood`): the JSON API under `/api`. Errors are `{ "message": "..." }`.

Routes that use the database run on 8 worker threads (`workers.blood`), through the same `Edge` and `Api`. Pages and the health check stay on the main thread, so a slow query doesn't hold them up.

`accounts.blood` has sign up and log in, `sessions.blood` the cookies, `passwords.blood` the hashing, `todos.blood` the todo routes, `db.blood` the migrations and `config.blood` the settings. The tests run requests through all three layers without opening a socket.

## The page

It's plain Solid 2 and one stylesheet, in `web/src`: `App.tsx` picks the screen, `Auth.tsx` is sign up and log in, `Todos.tsx` the list, `Vial.tsx` the test tube and `lib/blood.ts` the drops and splatter. The design takes its mood from [blood-lang.org](https://blood-lang.org/). It works by keyboard and on a phone, and the animation turns off for people who ask for reduced motion.

`web/src/types.ts` is written by the server from its structs (`make types`). A server test fails when the two don't match.

## Know before you build on it

- **Accounts are for demos.** Passwords are hashed with Argon2id, and the hashes match the standard `argon2` tool's, but Blood's version is unaudited.
- **No password reset or email check yet.** Both need a way to send email. Until then, signing up also reveals whether an email has an account.
- **Sign-ups have no limit**, and anyone can lock an email out of logging in for 15 minutes by guessing at it.
- **Todos from before accounts are kept but hidden.** They have no `user_id`, so nobody sees them.
- **A crash stops the whole server.** An out-of-range index or an integer overflow in one request ends the process and drops every open connection. Run it under something that restarts it.
- **Up to 64 database requests can run or wait at once.** More than that get a `503`. Queries have no time limit, so 8 stuck ones hold up every other todo request.
- **Start one server at a time after adding a migration.** Blood's migrator takes no lock.
- **Malformed, oversized and overload answers** (400, 413, 503) don't go through `Edge`, so they aren't logged and don't carry its headers.
- **TLS:** put a proxy such as Caddy or kamal-proxy in front.

## License

Licensed under either of [Apache License, Version 2.0](LICENSE-APACHE) or [MIT license](LICENSE-MIT), at your option.
