#!/bin/sh
# Signs up and uses a running app, to check that the page, API and database work together:
# smoke-test.sh http://localhost:3000. It leaves a test account behind.
set -eu

url=$1
jar=$(mktemp)
trap 'rm -f "$jar"' EXIT

# call METHOD PATH [JSON]: prints the answer, and fails on a 4xx or 5xx.
call() {
  method=$1 path=$2
  shift 2
  [ $# -eq 0 ] || set -- -H "Content-Type: application/json" --data "$1"
  curl -sS --fail-with-body --max-time 10 -b "$jar" -c "$jar" -X "$method" "$@" "$url$path"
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
answer=$(call GET "$script")
expect "its script loads" "$answer" "addEventListener"

email="smoke-$(date +%s)-$$@example.test"
account=$(printf '{"email":"%s","password":"correct horse"}' "$email")
answer=$(call POST /api/auth/signup "$account")
expect "signing up works" "$answer" "$email"
answer=$(call GET /api/auth/me)
expect "the session works" "$answer" "$email"
answer=$(call POST /api/todos '{"title":"Smoke test"}')
expect "a todo is saved" "$answer" '"done":false'
answer=$(call GET /api/todos)
expect "the list has it" "$answer" '"title":"Smoke test"'
call POST /api/auth/logout
answer=$(call GET /api/auth/me 2>/dev/null || true)
expect "logging out works" "$answer" "Log in to continue."
