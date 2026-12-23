# Plan

**Finished looks like:** clone the repo, run one command, and get a Solid todo app on a Blood API and Postgres, with tests that pass.

- [x] **1. Server.** Health check, static files, security headers, request IDs, logs, clean shutdown.
- [ ] **2. Todos on Postgres.** Done when the todo routes work against a real database, with migrations and tests.
- [ ] **3. Solid frontend.** Copied from `rust-solid-starter`. Done when the page uses the API and its TypeScript types are generated from the server.
- [ ] **4. Accounts.** Sign up, log in, log out. Done when todos belong to a user. Demo only: the password hashing is unaudited.
- [ ] **5. Docker and CI.** Done when one image serves the app and CI runs every test.

## Decisions

- **New repo with its own history**, not a fork of `rust-solid-starter`.
- **Built on Blood's `http` package** rather than our own HTTP server.
- **Frontend files are held in memory.** No request path reaches the disk, so a URL can't escape the folder.
- **A missing `/assets/` file is a 404**, not the page. The Rust template returns the page there.
- **Pinned to Blood 0.0.19.** Upgrade on purpose, not by accident.
