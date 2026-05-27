#!/usr/bin/env bash
# =====================================================
# TeamSync - One-shot project setup
# Usage:
#   ./setup.sh             # prepare env + npm install + start docker stack + seed roles + demo data
#   ./setup.sh --no-docker # only copy .env files and install npm deps locally
#   ./setup.sh --rebuild   # force docker image rebuild (also re-runs npm install)
#   ./setup.sh --no-demo   # skip the heavy demo seed (only seed roles)
#   ./setup.sh --no-install # skip host-side npm install
#   ./setup.sh --down      # stop and remove the docker stack
# =====================================================
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'
log()  { echo -e "${GREEN}[setup]${NC} $*"; }
warn() { echo -e "${YELLOW}[setup]${NC} $*"; }
err()  { echo -e "${RED}[setup]${NC} $*" >&2; }

MODE="docker"
REBUILD=0
TAKE_DOWN=0
RUN_DEMO=1
RUN_INSTALL=1
for arg in "$@"; do
  case "$arg" in
    --no-docker)  MODE="local" ;;
    --rebuild)    REBUILD=1 ;;
    --down)       TAKE_DOWN=1 ;;
    --no-demo)    RUN_DEMO=0 ;;
    --no-install) RUN_INSTALL=0 ;;
    -h|--help)
      sed -n '2,13p' "$0"; exit 0 ;;
    *) err "Unknown flag: $arg"; exit 1 ;;
  esac
done

# ---------- 1. Prepare .env files ----------
prepare_env() {
  local dir="$1"
  if [[ ! -f "$dir/.env" ]]; then
    if [[ -f "$dir/.env.example" ]]; then
      cp "$dir/.env.example" "$dir/.env"
      log "Created $dir/.env from .env.example"
      warn "  -> Edit $dir/.env and fill in real secrets (Google OAuth, SESSION_SECRET, ...)"
    else
      err "Missing $dir/.env.example"; exit 1
    fi
  else
    log "$dir/.env already exists, leaving it untouched"
  fi
}

prepare_env "backend"
prepare_env "client"

# ---------- 2. Host-side npm install (for IDE intellisense / lint / type-check) ----------
# In docker mode the dependencies inside the containers live in named volumes,
# so editors on the host can't see them. We install on the host too unless
# --no-install is passed.
host_install() {
  local dir="$1"
  if [[ ! -f "$dir/package.json" ]]; then
    warn "$dir/package.json not found, skipping"
    return
  fi
  log "Installing $dir dependencies on host..."
  if [[ -f "$dir/package-lock.json" ]]; then
    (cd "$dir" && npm ci --no-audit --no-fund) \
      || (warn "npm ci failed in $dir, falling back to npm install" \
          && cd "$dir" && npm install --no-audit --no-fund)
  else
    (cd "$dir" && npm install --no-audit --no-fund)
  fi
}

if [[ $RUN_INSTALL -eq 1 ]]; then
  if command -v node >/dev/null && command -v npm >/dev/null; then
    host_install "backend"
    host_install "client"
  else
    warn "Node.js / npm not found on host — skipping host-side npm install."
    warn "Install Node.js >= 20 to get IDE intellisense, then re-run with: ./setup.sh --no-demo --no-docker"
  fi
fi

# ---------- Optional: tear down ----------
if [[ $TAKE_DOWN -eq 1 ]]; then
  log "Stopping docker stack..."
  docker compose down
  exit 0
fi

# ---------- 3a. Local mode (no docker) ----------
if [[ "$MODE" == "local" ]]; then
  command -v node >/dev/null || { err "Node.js is required (>= 20)"; exit 1; }
  command -v npm  >/dev/null || { err "npm is required"; exit 1; }

  cat <<EOF

${GREEN}Local install complete.${NC}
Next steps:
  1. Make sure MongoDB is running with replica set enabled and MONGO_URI in
     backend/.env points to it (Atlas or \`mongod --replSet rs0\` + rs.initiate()).
  2. Seed roles:                  cd backend && npm run seed
  3. Seed demo data (optional):   cd backend && npm run seed:demo
  4. Start backend:               cd backend && npm run dev
  5. Start frontend (port 3000):  cd client  && npx vite --port 3000
EOF
  exit 0
fi

# ---------- 3b. Docker mode ----------
command -v docker >/dev/null || { err "Docker is required"; exit 1; }
docker compose version >/dev/null 2>&1 || { err "Docker Compose v2 is required (use 'docker compose')"; exit 1; }

if [[ $REBUILD -eq 1 ]]; then
  log "Rebuilding images (no cache)..."
  docker compose build --no-cache
fi

log "Starting docker stack (mongo + backend + client)..."
docker compose up -d --build

log "Waiting for MongoDB to become healthy (this also initiates the replica set on first run)..."
status="starting"
for i in {1..60}; do
  status=$(docker inspect -f '{{.State.Health.Status}}' teamsync-mongo 2>/dev/null || echo "starting")
  if [[ "$status" == "healthy" ]]; then break; fi
  sleep 2
done
[[ "$status" == "healthy" ]] || { err "MongoDB did not become healthy in time"; docker compose logs mongo | tail -50; exit 1; }
log "MongoDB is healthy (replica set rs0)."

log "Seeding roles & permissions..."
docker compose exec -T backend npm run seed \
  || warn "Seed step failed (re-run later with: docker compose exec backend npm run seed)"

if [[ $RUN_DEMO -eq 1 ]]; then
  log "Seeding large demo dataset (users, workspaces, projects, tasks)..."
  docker compose exec -T backend npm run seed:demo \
    || warn "Demo seed failed (re-run later with: docker compose exec backend npm run seed:demo)"
fi

cat <<EOF

${GREEN}TeamSync is up.${NC}
  Frontend: http://localhost:3000
  Backend:  http://localhost:8000/api
  Mongo:    mongodb://localhost:27017/teamsync_db?replicaSet=rs0

Demo login (shared password for ALL demo users): ${YELLOW}Password@123${NC}
  Owner:   owner@teamsync.demo
  Admin:   alice@teamsync.demo  /  brian@teamsync.demo
  Member:  charlie@teamsync.demo, diana@teamsync.demo, ... (see SETUP.md)

Useful commands:
  docker compose logs -f backend
  docker compose logs -f client
  docker compose exec backend npm run seed         # roles only
  docker compose exec backend npm run seed:demo    # large demo dataset
  docker compose down              # stop everything
  docker compose down -v           # stop + wipe Mongo data
EOF
