# Working in this repo

- The server is in Blood, pinned to 0.0.19 by `toolchain` in `server/package.blood`. Blood changes fast, so check `blood guide` and `blood guide std` instead of guessing syntax.
- Loop: `cd server`, edit, `blood test`. The database tests need `TEST_DATABASE_URL` (see the README). Before a commit, also run `blood check` and `blood lint` (ignore lint advice about `.blood/pkgs` and `http.`/`tls.` names, which is Blood's own code).
- **A runtime trap stops the whole server, not one request.** With anything that comes from a request, use operations that fail instead of trapping: `v.get_view(i)` rather than `v[i]`, `checked_add` rather than `+`.
- Give any route that can wait, such as on the database, the `.Worker {}` plan in `api.blood`. Every other route runs on the main thread, where waiting stops the whole server.
- Only `shareable` services reach a worker thread. `sql.Db` isn't one, so `ApiWorker` takes the connection pool instead.
- Write queries as `sql"... $value"` literals, which bind values as parameters. Add migrations to the end of the list in `db.blood`, and never edit one that has shipped.
- Tests get no live services by default. Name each one, as `ToPostgres` does in `todos_tests.blood`.
- What's next is in `docs/plan.md`. Record changes in `CHANGELOG.md`.
