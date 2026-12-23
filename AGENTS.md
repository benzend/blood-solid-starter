# Working in this repo

- The server is in Blood, pinned to 0.0.19 by `toolchain` in `server/package.blood`. Blood changes fast, so check `blood guide` and `blood guide std` instead of guessing syntax.
- Loop: `cd server`, edit, `blood test`. Before a commit, also run `blood check` and `blood lint` (ignore lint advice about `.blood/pkgs` and `http.`/`tls.` names, which is Blood's own code).
- **A runtime trap stops the whole server, not one request.** With anything that comes from a request, use operations that fail instead of trapping: `v.get_view(i)` rather than `v[i]`, `checked_add` rather than `+`.
- Handlers run one at a time on one thread, so don't block in them.
- What's next is in `docs/plan.md`. Record changes in `CHANGELOG.md`.
