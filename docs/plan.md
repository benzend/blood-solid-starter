# Plan

**Finished looks like:** clone the repo, run one command, and get a Solid todo app on a Blood API and Postgres, with tests that pass.

- [x] **1. Server.** Health check, static files, security headers, request IDs, logs, clean shutdown.
- [x] **2. Todos on Postgres.** List, add, tick off and delete, with migrations, worker threads and tests on a real database.
- [ ] **3. Solid frontend, with its own look.** Code copied from `rust-solid-starter`, design new (see below). Done when the page uses the API, its TypeScript types are generated from the server, and the design works on a phone, by keyboard and with reduced motion.
- [ ] **4. Accounts.** Sign up, log in, log out. Done when todos belong to a user. Demo only: the password hashing is unaudited.
- [ ] **5. Docker and CI.** Done when one image serves the app and CI runs every test.

## Design direction

Inspired by [blood-lang.org](https://blood-lang.org/), without copying its logo, art or font.

- **Look:** near-black page, one monospace font, white and gray text, and a single blood red. Short lowercase sentences.
- **Signature:** rough-edged red paint, as on their highlighted words. Here it marks what you did: ticking a todo off drags a red stroke through it.
- **Fun:** a drop falls when you finish a todo and fills a small vial, which is the progress count. Deleting one leaves a splatter that fades.
- **Limits:** red never carries meaning alone, text keeps readable contrast, and reduced motion turns the animation off.

## Decisions

- **New repo with its own history**, not a fork of `rust-solid-starter`.
- **Built on Blood's `http` package** rather than our own HTTP server.
- **Frontend files are held in memory.** No request path reaches the disk, so a URL can't escape the folder.
- **A missing `/assets/` file is a 404**, not the page. The Rust template returns the page there.
- **Database routes run on worker threads.** Blood's server is a single thread, so one slow query would stop every request.
- **The database is checked before each query.** It costs a round trip, and without it requests fail after Postgres restarts.
- **Pinned to Blood 0.0.19.** Upgrade on purpose, not by accident.
