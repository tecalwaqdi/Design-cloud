#!/usr/bin/env bash
# One command for a local run: ./scripts/dev.sh up | down | status | logs [service]
# Everything listens on this machine only. No broker key is needed.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT=$PWD; RUN=$ROOT/var/run; LOG=$ROOT/var/log
DC="docker compose -f docker-compose.dev.yml"
SERVICES="quant browser api worker watchdog web"
alive() { [ -f "$RUN/$1.pid" ] && kill -0 "$(cat "$RUN/$1.pid")" 2>/dev/null; }
start() { # name, folder, command...
  local n=$1 d=$2; shift 2
  alive "$n" && return 0
  (cd "$ROOT/$d"; nohup setsid "$@" >> "$LOG/$n.log" 2>&1 & echo $! > "$RUN/$n.pid")
}
wait_for() { for _ in $(seq 1 90); do curl -fsS -o /dev/null "$2" 2>/dev/null && return 0; sleep 0.5; done; echo "$1 did not start. See $LOG/$1.log" >&2; tail -n 15 "$LOG/$1.log" >&2; exit 1; }
need() { command -v "$1" >/dev/null || { echo "Missing: $1. $2" >&2; exit 1; }; }

# NATIVE_DB=1 runs PostgreSQL and Redis as plain programs, for machines without Docker. Their data stays in var/.
PGBIN=${PGBIN:-/usr/lib/postgresql/16/bin}; PGDIR=$ROOT/var/pg; RDIR=$ROOT/var/redis
db_up() {
  [ -n "${NATIVE_DB:-}" ] || { $DC up -d --wait; return; }
  mkdir -p "$RDIR"; chmod 700 "$RDIR"
  if [ ! -f "$PGDIR/PG_VERSION" ]; then "$PGBIN/initdb" -D "$PGDIR" -U gat --auth-host=scram-sha-256 --auth-local=reject --pwfile=<(echo gat) >/dev/null; fi
  "$PGBIN/pg_ctl" -D "$PGDIR" status >/dev/null || { rm -f "$PGDIR/postmaster.pid"; "$PGBIN/pg_ctl" -D "$PGDIR" -w -l "$LOG/postgres.log" -o "-p 55432 -c listen_addresses=127.0.0.1 -c unix_socket_directories=" start >/dev/null; }
  PGPASSWORD=gat "$PGBIN/psql" -h 127.0.0.1 -p 55432 -U gat -d postgres -tAc "select 1 from pg_database where datname='gat'" | grep -q 1 || PGPASSWORD=gat "$PGBIN/createdb" -h 127.0.0.1 -p 55432 -U gat gat
  redis-cli -p 56379 ping >/dev/null 2>&1 || redis-server --port 56379 --bind 127.0.0.1 --dir "$RDIR" --appendonly yes --daemonize yes --logfile "$LOG/redis.log" >/dev/null
}
db_down() { if [ -n "${NATIVE_DB:-}" ]; then "$PGBIN/pg_ctl" -D "$PGDIR" -m fast stop || true; redis-cli -p 56379 shutdown || true; else $DC stop; fi; }
db_status() { if [ -n "${NATIVE_DB:-}" ]; then "$PGBIN/pg_ctl" -D "$PGDIR" status >/dev/null && echo "postgres: running" || echo "postgres: stopped"; redis-cli -p 56379 ping >/dev/null 2>&1 && echo "redis: running" || echo "redis: stopped"; else $DC ps --format '{{.Service}}: {{.Status}}'; fi; }

case "${1:-up}" in
  up)
    need node "Install Node.js 22 or newer."; [ -n "${NATIVE_DB:-}" ] || need docker "Install Docker."; need python3 "Install Python 3.11 or newer."
    command -v pnpm >/dev/null || corepack enable pnpm
    mkdir -p "$RUN" "$LOG"
    [ -d node_modules ] || pnpm install --frozen-lockfile
    ./scripts/init-env.sh
    set -a; . ./.env; set +a
    db_up
    if [ ! -x services/quant/.venv/bin/uvicorn ]; then
      if command -v uv >/dev/null; then (cd services/quant && uv sync --frozen --no-dev --no-install-project)
      else (cd services/quant && python3 -m venv .venv && .venv/bin/pip install -q "fastapi>=0.115,<1" "uvicorn>=0.32,<1" "numpy>=2,<3" "pydantic>=2.9,<3" "fpdf2>=2.8,<3" "uharfbuzz>=0.45"); fi
    fi
    [ -n "${SKIP_BUILD:-}" ] || pnpm -r build
    (cd apps/api && npx prisma migrate deploy)
    start quant services/quant .venv/bin/uvicorn gat_quant.app:app --port 8000 --log-level warning
    start browser apps/browser-worker node dist/server.js
    start api apps/api node dist/main.js
    wait_for api http://127.0.0.1:4000/api/health
    start worker apps/api node dist/worker.js
    start watchdog apps/api node dist/watchdog.js
    start web apps/web npx next start -H 127.0.0.1 -p 3000
    wait_for web http://127.0.0.1:3000/
    echo; echo "Ready: $APP_ORIGIN"
    echo "Owner setup code (first run only): $SETUP_TOKEN"
    echo "Stop everything: ./scripts/dev.sh down" ;;
  down)
    for s in $SERVICES; do if alive "$s"; then kill -TERM -- "-$(cat "$RUN/$s.pid")" 2>/dev/null || kill "$(cat "$RUN/$s.pid")"; echo "stopped $s"; fi; rm -f "$RUN/$s.pid"; done
    db_down ;;
  status) for s in $SERVICES; do alive "$s" && echo "$s: running" || echo "$s: stopped"; done; db_status ;;
  logs) tail -n 100 -f "$LOG/${2:-api}.log" ;;
  *) echo "Usage: $0 up | down | status | logs [service]"; exit 1 ;;
esac
