# Changelog

## 2026-12-23

- The page moved to Solid 2. Its script grew from 11 to 28 KB compressed.
- `make bench` compares this server's speed with the Rust template's.
- A Docker image for the whole app, and CI that runs every test and tries the image.
- `server health` checks a running server.
- Fixed: a fresh clone on a new machine couldn't build the server. `make setup` now fetches Blood's packages.
- Accounts: sign up, log in and log out. Everyone has their own todos.
- Passwords are hashed with Argon2id, sessions last 30 days, and guessing stops after 10 tries.
- Fixed: a zero byte in a todo title gave a 500. It's now a 422.

## 2026-12-22

- The page: a Solid todo app with its own design. Ticking a todo off paints it out and drops blood into a vial, and deleting one splatters.
- The page's TypeScript types are written from the server's structs with `make types`, and a test catches any mismatch.
- A `Makefile` for both halves.
- Todos API on Postgres: list, add, tick off and delete. The server now needs `DATABASE_URL`, and creates its tables when it starts.
- Database routes run on worker threads, so a slow query doesn't hold up pages or the health check.
- `compose.yaml` runs Postgres for development.
- First version of the server: `/api/health`, the built frontend with gzip and caching, security headers, cross-site request blocking, request IDs, text or JSON logs, and clean shutdown.
- Licensed under MIT or Apache 2.0, the same as `rust-solid-starter`.
