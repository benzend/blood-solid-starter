# Plan

**Finished looks like:** clone the repo, run one command, and get a Solid todo app on a Blood API and Postgres, with tests that pass.

- [x] **1. Server.** Health check, static files, security headers, request IDs, logs, clean shutdown.
- [x] **2. Todos on Postgres.** List, add, tick off and delete, with migrations, worker threads and tests on a real database.
- [x] **3. Solid frontend, with its own look.** A page on the API, with TypeScript types written by the server. It works on a phone, by keyboard and with reduced motion.
- [x] **4. Accounts.** Sign up, log in, log out, and todos that belong to a user. Demo only: the password hashing is unaudited.
- [x] **5. Docker and CI.** One image serves the app, and CI runs every test and tries the image.

## Design direction

Inspired by [blood-lang.org](https://blood-lang.org/), without copying its logo, art or font.

- **Look:** a clotted near-black page, one monospace font (Martian Mono), text the straw color of plasma, and a single blood red.
- **Signature:** rough-edged red paint, as on their highlighted words. Here it marks what you did: ticking a todo off drags a red stroke through it.
- **Fun:** finishing a todo sends a drop into a test tube with one mark per todo, which spills over when all are done. Deleting one leaves a splatter that fades.
- **Limits:** red never carries meaning alone, text keeps readable contrast, and reduced motion turns the animation off.

## Decisions

- **New repo with its own history**, not a fork of `rust-solid-starter`.
- **Built on Blood's `http` package** rather than our own HTTP server.
- **Frontend files are held in memory.** No request path reaches the disk, so a URL can't escape the folder.
- **A missing `/assets/` file is a 404**, not the page. The Rust template returns the page there.
- **No router or CSS framework.** There are two screens and one stylesheet, and who's logged in decides which one shows.
- **Sessions are kept in Postgres**, not in signed cookies, so logging out ends them for good. Only a hash of each token is stored.
- **Login attempts are counted in Postgres**, so the limit covers every worker thread and survives a restart.
- **Database routes run on worker threads.** Blood's server is a single thread, so one slow query would stop every request.
- **The database is checked before each query.** It costs a round trip, and without it requests fail after Postgres restarts.
- **CI checks the Blood download against a checksum in this repo**, so a changed release file fails the build.
- **Pinned to Blood 0.0.19.** Upgrade on purpose, not by accident.
