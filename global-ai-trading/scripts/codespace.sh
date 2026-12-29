#!/usr/bin/env bash
# A free trial machine in the browser (GitHub Codespaces). setup runs once, start runs each time it opens.
set -euo pipefail
cd "$(dirname "$0")/.."
export NATIVE_DB=1
case "${1:-}" in
  setup)
    sudo apt-get update -qq; sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq postgresql-16 redis-server python3 python3-venv openssl curl
    # The packaged services are not used. dev.sh starts its own copies, with their data in var/.
    sudo service postgresql stop >/dev/null 2>&1 || true; sudo service redis-server stop >/dev/null 2>&1 || true
    command -v pnpm >/dev/null || npm install -g pnpm@10
    pnpm install --frozen-lockfile
    (cd apps/browser-worker && npx playwright-core install --with-deps chromium) || echo "Chromium was not installed. Only the browser sessions page needs it."
    # Building here makes the first start quick.
    pnpm -r build ;;
  start)
    if [ -n "${CODESPACE_NAME:-}" ]; then
      export APP_ORIGIN="https://$CODESPACE_NAME-3000.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
    fi
    ./scripts/init-env.sh >/dev/null
    # GitHub's tunnel hands requests over as if they came from localhost.
    [ -z "${CODESPACE_NAME:-}" ] || grep -q ^FORWARDED_ORIGIN= .env || echo "FORWARDED_ORIGIN=http://localhost:3000,https://localhost:3000" >> .env
    # After a stop, process numbers written earlier may belong to other programs.
    curl -fsS -o /dev/null http://127.0.0.1:4000/api/health 2>/dev/null || rm -f var/run/*.pid
    pg_isready -q -h 127.0.0.1 -p 55432 || rm -f var/pg/postmaster.pid
    if ls apps/web/.next/BUILD_ID apps/api/dist/main.js >/dev/null 2>&1; then SKIP_BUILD=1 ./scripts/dev.sh up; else ./scripts/dev.sh up; fi ;;
  show)
    for _ in $(seq 120); do curl -fsS -o /dev/null http://127.0.0.1:3000/api/health 2>/dev/null && break; sleep 2; done
    set -a; . ./.env; set +a
    printf '\n==============================================\n  Global AI Trading\n  Address:          %s\n  Owner setup code: %s\n==============================================\nVirtual money only. It stops when this Codespace stops.\n\n' "$APP_ORIGIN" "$SETUP_TOKEN" ;;
  *) echo "Usage: $0 setup | start | show"; exit 1 ;;
esac
