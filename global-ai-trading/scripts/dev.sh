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

case "${1:-up}" in
  up)
    need node "Install Node.js 22 or newer."; need docker "Install Docker."; need python3 "Install Python 3.11 or newer."
    command -v pnpm >/dev/null || corepack enable pnpm
    mkdir -p "$RUN" "$LOG"
    [ -d node_modules ] || pnpm install --frozen-lockfile
    ./scripts/init-env.sh
    set -a; . ./.env; set +a
    $DC up -d --wait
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
    $DC stop ;;
  status) for s in $SERVICES; do alive "$s" && echo "$s: running" || echo "$s: stopped"; done; $DC ps --format '{{.Service}}: {{.Status}}' ;;
  logs) tail -n 100 -f "$LOG/${2:-api}.log" ;;
  *) echo "Usage: $0 up | down | status | logs [service]"; exit 1 ;;
esac
