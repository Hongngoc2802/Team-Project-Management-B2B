#!/usr/bin/env bash
# =====================================================
# TeamSync - dev runner
# Starts the backend (port 8000) and frontend (port 3000) in parallel,
# prefixes each line of their output with [backend] / [client], and stops
# both cleanly on Ctrl+C.
#
# Usage:
#   ./dev.sh                # run both apps in the foreground (logs streamed)
#   ./dev.sh --background   # detach to logs/ files; use ./stop.sh to stop
#   ./dev.sh --skip-mongo   # don't auto-start the docker mongo container
# =====================================================
set -uo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; CYAN='\033[0;36m'; NC='\033[0m'
log()  { echo -e "${GREEN}[dev]${NC} $*"; }
warn() { echo -e "${YELLOW}[dev]${NC} $*"; }
err()  { echo -e "${RED}[dev]${NC} $*" >&2; }

BACKGROUND=0
SKIP_MONGO=0
for arg in "$@"; do
  case "$arg" in
    --background|-d) BACKGROUND=1 ;;
    --skip-mongo)    SKIP_MONGO=1 ;;
    -h|--help) sed -n '2,12p' "$0"; exit 0 ;;
    *) err "Unknown flag: $arg"; exit 1 ;;
  esac
done

LOG_DIR="$ROOT_DIR/logs"
mkdir -p "$LOG_DIR"
BACKEND_LOG="$LOG_DIR/backend.log"
CLIENT_LOG="$LOG_DIR/client.log"
PID_DIR="$ROOT_DIR/.dev-pids"
mkdir -p "$PID_DIR"
BACKEND_PID_FILE="$PID_DIR/backend.pid"
CLIENT_PID_FILE="$PID_DIR/client.pid"

# ---------- prerequisites ----------
[[ -f backend/package.json ]] || { err "backend/package.json not found"; exit 1; }
[[ -f client/package.json  ]] || { err "client/package.json not found";  exit 1; }
command -v node >/dev/null    || { err "Node.js >= 20 required"; exit 1; }
command -v npm  >/dev/null    || { err "npm required"; exit 1; }

if [[ ! -f backend/.env ]]; then
  warn "backend/.env not found — copying from backend/.env.example"
  cp backend/.env.example backend/.env
fi
if [[ ! -f client/.env ]]; then
  warn "client/.env not found — copying from client/.env.example"
  cp client/.env.example client/.env
fi

if [[ ! -d backend/node_modules ]]; then
  log "Installing backend deps..."
  (cd backend && npm install --no-audit --no-fund)
fi
if [[ ! -d client/node_modules ]]; then
  log "Installing client deps..."
  (cd client && npm install --no-audit --no-fund)
fi

# ---------- mongo ----------
if [[ $SKIP_MONGO -eq 0 ]] && command -v docker >/dev/null; then
  if docker compose ps --format '{{.Name}} {{.State}}' 2>/dev/null | grep -q "teamsync-mongo running"; then
    log "Mongo already running."
  else
    log "Starting Mongo (docker compose up -d mongo)..."
    docker compose up -d mongo >/dev/null
    # Brief wait for healthcheck
    for i in {1..20}; do
      status=$(docker inspect -f '{{.State.Health.Status}}' teamsync-mongo 2>/dev/null || echo "starting")
      [[ "$status" == "healthy" ]] && break
      sleep 1
    done
    [[ "${status:-}" == "healthy" ]] && log "Mongo healthy." \
      || warn "Mongo may not be healthy yet — backend will retry."
  fi
fi

# ---------- ports already taken? ----------
port_in_use() { (echo > "/dev/tcp/127.0.0.1/$1") >/dev/null 2>&1; }
if port_in_use 8000; then
  err "Port 8000 is already in use. Stop the other process or run ./stop.sh first."
  exit 1
fi
if port_in_use 3000; then
  err "Port 3000 is already in use. Stop the other process or run ./stop.sh first."
  exit 1
fi

# ---------- streaming helper ----------
prefix_stream() {
  local label="$1" color="$2"
  while IFS= read -r line; do
    echo -e "${color}[${label}]${NC} ${line}"
  done
}

# ---------- background mode ----------
if [[ $BACKGROUND -eq 1 ]]; then
  log "Starting backend in background (logs: $BACKEND_LOG)"
  ( cd backend && nohup npm run dev > "$BACKEND_LOG" 2>&1 & echo $! > "$BACKEND_PID_FILE" )
  log "Starting client in background  (logs: $CLIENT_LOG)"
  ( cd client  && nohup npm run dev > "$CLIENT_LOG"  2>&1 & echo $! > "$CLIENT_PID_FILE" )

  cat <<EOF

${GREEN}TeamSync dev is starting in the background.${NC}
  Backend: http://localhost:8000   (logs: $BACKEND_LOG, pid: $(cat $BACKEND_PID_FILE))
  Client:  http://localhost:3000   (logs: $CLIENT_LOG,  pid: $(cat $CLIENT_PID_FILE))

  tail -f $BACKEND_LOG
  tail -f $CLIENT_LOG
  ./stop.sh                    # stop both
EOF
  exit 0
fi

# ---------- foreground mode (default) ----------
log "Starting backend on :8000 and client on :3000  (Ctrl+C to stop both)"
( cd backend && npm run dev 2>&1 ) | prefix_stream "backend" "$GREEN" &
BACKEND_PID=$!
echo "$BACKEND_PID" > "$BACKEND_PID_FILE"

( cd client && npm run dev 2>&1 ) | prefix_stream "client " "$CYAN" &
CLIENT_PID=$!
echo "$CLIENT_PID" > "$CLIENT_PID_FILE"

cleanup() {
  echo
  log "Shutting down..."
  for pid in "$BACKEND_PID" "$CLIENT_PID"; do
    if [[ -n "${pid:-}" ]] && kill -0 "$pid" 2>/dev/null; then
      pkill -P "$pid" 2>/dev/null || true
      kill "$pid" 2>/dev/null || true
    fi
  done
  wait 2>/dev/null || true
  rm -f "$BACKEND_PID_FILE" "$CLIENT_PID_FILE"
  log "Stopped."
}
trap cleanup INT TERM EXIT

wait
