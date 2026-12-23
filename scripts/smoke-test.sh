#!/bin/sh
# Signs up and uses a running app, to check that the page, API and database work together:
# smoke-test.sh http://localhost:3000. It leaves a test account behind.
set -eu

url=$1
jar=$(mktemp)
trap 'rm -f "$jar"' EXIT

# call METHOD PATH [JSON]: prints the answer, and fails on a 4xx or 5xx.
call() {
  curl -sS --fail-with-body --max-time 10 -b "$jar" -c "$jar" -X "$1" "$url$2" \
    ${3:+-H "Content-Type: application/json" --data "$3"}
}

expect() {
  case "$2" in
    *"$3"*) echo "ok: $1" ;;
    *) echo "FAILED: $1. Expected $3 in: $2" >&2; exit 1 ;;
  esac
}

page=$(call GET /)
expect "the page loads" "$page" '<div id="root">'
script=$(printf '%s' "$page" | sed -n 's/.*src="\(\/assets\/[^"]*\.js\)".*/\1/p')
expect "its script loads" "$(call GET "$script" | wc -c | awk '$1 > 1000 {print "big"}')" big
expect "signing up works" "$(call POST /api/auth/signup "{\"email\":\"smoke-$(date +%s)-$$@example.test\",\"password\":\"correct horse\"}")" '"email":"smoke-'
expect "the session works" "$(call GET /api/auth/me)" '"email":"smoke-'
expect "a todo is saved" "$(call POST /api/todos '{"title":"Smoke test"}')" '"done":false'
expect "the list has it" "$(call GET /api/todos)" '"title":"Smoke test"'
call POST /api/auth/logout
expect "logging out works" "$(call GET /api/auth/me 2>/dev/null || true)" "Log in to continue."
