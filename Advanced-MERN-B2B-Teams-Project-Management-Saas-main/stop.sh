#!/usr/bin/env bash
# =====================================================
# TeamSync - stop dev servers
# Stops the backend (:8000) and client (:3000) started via ./dev.sh.
# Tries pid files first, then falls back to port-based / pattern-based kill.
#
# Usage:
#   ./stop.sh             # stop backend + client only
#   ./stop.sh --all       # also stop the docker mongo container
# =====================================================
set -uo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'
log()  { echo -e "${GREEN}[stop]${NC} $*"; }
warn() { echo -e "${YELLOW}[stop]${NC} $*"; }
err()  { echo -e "${RED}[stop]${NC} $*" >&2; }

STOP_MONGO=0
for arg in "$@"; do
  case "$arg" in
    --all|--with-mongo) STOP_MONGO=1 ;;
    -h|--help) sed -n '2,12p' "$0"; exit 0 ;;
    *) err "Unknown flag: $arg"; exit 1 ;;
  esac
done

PID_DIR="$ROOT_DIR/.dev-pids"

kill_tree() {
  local pid="$1"
  [[ -z "$pid" ]] && return 0
  if kill -0 "$pid" 2>/dev/null; then
    pkill -P "$pid" 2>/dev/null || true
    kill "$pid" 2>/dev/null || true
    sleep 0.3
    if kill -0 "$pid" 2>/dev/null; then
      kill -9 "$pid" 2>/dev/null || true
    fi
    return 0
  fi
  return 1
}

# 1. Kill via pid files
killed_any=0
for service in backend client; do
  pid_file="$PID_DIR/$service.pid"
  if [[ -f "$pid_file" ]]; then
    pid=$(cat "$pid_file" 2>/dev/null || true)
    if kill_tree "$pid"; then
      log "Stopped $service (pid $pid)"
      killed_any=1
    fi
    rm -f "$pid_file"
  fi
done

# 2. Fallback — kill anything bound to ports 8000 / 3000
fallback_kill_port() {
  local port="$1" label="$2"
  if command -v lsof >/dev/null; then
    pids=$(lsof -t -i ":$port" -sTCP:LISTEN 2>/dev/null || true)
  elif command -v fuser >/dev/null; then
    pids=$(fuser "$port"/tcp 2>/dev/null | tr -s ' ' '\n' | grep -E '^[0-9]+$' || true)
  else
    pids=""
  fi
  if [[ -n "$pids" ]]; then
    for p in $pids; do
      kill_tree "$p" && { log "Killed $label process on :$port (pid $p)"; killed_any=1; }
    done
  fi
}
fallback_kill_port 8000 "backend"
fallback_kill_port 3000 "client"

# 3. Last-resort pattern match (in case the above missed orphan ts-node-dev / vite)
pkill -f "ts-node-dev --files src/index.ts" 2>/dev/null && {
  log "Killed leftover ts-node-dev backend"; killed_any=1; } || true
pkill -f "vite.*--port 3000" 2>/dev/null && {
  log "Killed leftover vite client"; killed_any=1; } || true

# 4. Optionally stop Mongo
if [[ $STOP_MONGO -eq 1 ]]; then
  if command -v docker >/dev/null; then
    log "Stopping docker mongo (compose stop mongo)..."
    docker compose stop mongo >/dev/null 2>&1 || warn "docker compose stop failed"
  else
    warn "Docker not found — skipping mongo."
  fi
fi

if [[ $killed_any -eq 0 ]]; then
  log "Nothing to stop."
else
  log "Done."
fi
