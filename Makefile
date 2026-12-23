# Every command that needs the database uses these. Override them in your shell.
export DATABASE_URL ?= postgres://app:app@127.0.0.1:5432/app
export TEST_DATABASE_URL ?= $(DATABASE_URL)

.DEFAULT_GOAL := help
.PHONY: help setup db dev server web types test check build start docker bench

help: ## Show available commands
	@grep -E '^[a-z-]+:.*## ' Makefile | awk 'BEGIN {FS = ":.*## "}; {printf "  make %-8s %s\n", $$1, $$2}'

setup: ## Install both halves' packages
	cd server && blood pkg fetch
	cd web && pnpm install

db: ## Start Postgres in Docker (skip this if you have your own)
	docker compose up -d --wait

dev: ## Run the server (:3000) and the page with hot reload (:5173)
	@$(MAKE) -j2 server web

server: ## Run only the server
	cd server && blood run

web: ## Run only the page
	cd web && pnpm dev

types: ## Rewrite web/src/types.ts from the server's structs
	cd server && blood run server.main -- types

test: ## Run every test
	cd server && blood test
	cd web && pnpm test

check: ## Type-check and lint
	cd server && blood check
	cd web && pnpm lint && pnpm typecheck

build: ## Build the page and the server
	cd web && pnpm build
	cd server && blood build -o server

start: build ## Build, then run the finished app on :3000
	cd server && ./server

docker: ## Build the image and run the app and Postgres in Docker, on :3000
	docker compose --profile app up --build

RUST ?= ../rust-solid-starter
bench: ## Compare speed with the Rust server in RUST=../rust-solid-starter
	python3 bench/run.py --rust $(RUST) --out bench/RESULTS.md
