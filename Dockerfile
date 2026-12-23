# syntax=docker/dockerfile:1

# ---- 1. Build the page ----
FROM node:24-alpine AS web
# Keep in step with "packageManager" in web/package.json.
RUN npm install -g pnpm@12.15.0
WORKDIR /app/web
COPY web/package.json web/pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY web/ ./
RUN pnpm build

# ---- 2. Build the server ----
FROM debian:trixie-slim AS server
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates clang curl git \
    && rm -rf /var/lib/apt/lists/*
COPY scripts/install-blood.sh /tmp/
RUN /tmp/install-blood.sh /opt/blood
WORKDIR /app/server
COPY server/package.blood server/package.lock ./
RUN /opt/blood/blood pkg fetch
COPY server/ ./
# "generic" runs on any 64-bit CPU. By default Blood builds for recent ones only.
RUN BLOOD_CPU=generic /opt/blood/blood build -o /usr/local/bin/server

# ---- 3. The image that ships: no shell, no package manager, not root ----
FROM gcr.io/distroless/cc-debian13:nonroot
COPY --from=server /usr/local/bin/server /app/server
COPY --from=web /app/web/dist /app/web/dist
ENV HOST=0.0.0.0 \
    PORT=3000 \
    STATIC_DIR=/app/web/dist \
    LOG_FORMAT=json
EXPOSE 3000
# The server asks itself, because the image has no curl.
HEALTHCHECK --interval=10s --timeout=5s --start-period=10s --retries=3 \
    CMD ["/app/server", "health"]
ENTRYPOINT ["/app/server"]
