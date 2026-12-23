# Changelog

## 2026-12-22

- Todos API on Postgres: list, add, tick off and delete. The server now needs `DATABASE_URL`, and creates its tables when it starts.
- Database routes run on worker threads, so a slow query doesn't hold up pages or the health check.
- `compose.yaml` runs Postgres for development.
- First version of the server: `/api/health`, the built frontend with gzip and caching, security headers, cross-site request blocking, request IDs, text or JSON logs, and clean shutdown.
- Licensed under MIT or Apache 2.0, the same as `rust-solid-starter`.
