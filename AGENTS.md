# Working in this repo

- The server is in Blood, pinned to 0.0.19 by `toolchain` in `server/package.blood`. Blood changes fast, so check `blood guide` and `blood guide std` instead of guessing syntax.
- On a fresh clone, run `make setup` first. Without `blood pkg fetch`, every Blood command refuses.
- Loop: `cd server`, edit, `blood test`. The database tests need `TEST_DATABASE_URL` (see the README). Before a commit, also run `blood check` and `blood lint` (ignore lint advice about `.blood/pkgs` and `http.`/`tls.` names, which is Blood's own code).
- **A runtime trap stops the whole server, not one request.** With anything that comes from a request, use operations that fail instead of trapping: `v.get_view(i)` rather than `v[i]`, `checked_add` rather than `+`.
- Give any route that can wait, such as on the database, the `.Worker {}` plan in `api.blood`. Every other route runs on the main thread, where waiting stops the whole server.
- Only `shareable` services reach a worker thread. `sql.Db` isn't one, so `ApiWorker` takes the connection pool instead.
- Write queries as `sql"... $value"` literals, which bind values as parameters. Add migrations to the end of the list in `db.blood`, and never edit one that has shipped.
- A new API route goes in the logged-in list in `answer` (`api.blood`) unless it's meant to be public. Every query on someone's data names their `user_id`.
- Tests get no live services by default. Name each one, as `ToPostgres` does in `todos_tests.blood`. `join` makes an account and `send_as` sends a request as that person.
- A struct the page sends or reads needs `@derive(server.Ts)` and a line in `typescript_types` (`types.blood`). Then run `make types`, which rewrites `web/src/types.ts`. Don't edit that file by hand.
- In `web/`, after an edit: `pnpm test`, `pnpm lint`, `pnpm typecheck`. The server reads `web/dist` once at startup, so rebuild and restart to see a change there.
- The page is on Solid 2, which differs from 1.x and from React: read `web/node_modules/solid-js/CHEATSHEET.md` first. A value you set reads back as the old one until Solid settles, so call `flush()` before relying on it or on the updated page.
- `vite-plugin-solid` and `@solidjs/testing-library` are pinned to prereleases, the only versions for Solid 2. Move to the finished ones when they're out.
- The page's Content-Security-Policy allows no inline styles or scripts and no outside requests. Set changing styles through Solid's `style={{ }}` object, never a string.
- In CSS, don't put a percentage `font-stretch` in the same rule as `font`. The build merges them into something browsers reject.
- Run `blood test`, `check` and `lint` one after another. At the same time, one cancels the other ("superseded").
- What's next is in `docs/plan.md`. Record changes in `CHANGELOG.md`.
