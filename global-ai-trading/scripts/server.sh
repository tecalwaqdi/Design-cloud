#!/usr/bin/env bash
# Staging and production on one server: ./scripts/server.sh <staging|production> <command>
set -euo pipefail
cd "$(dirname "$0")/.."
NAME=${1:-}; CMD=${2:-help}; shift $(( $# > 2 ? 2 : $# ))
case "$NAME" in staging|production) ;; *) cat <<'H'
Usage: ./scripts/server.sh <staging|production> <command>
  init <host>        Write settings, keys and a temporary certificate (once)
  up                 Build and start
  down               Stop the services. Data stays
  status | logs [service]
  update             Back up, build the current code, migrate, start
  rollback <version> Start an earlier image. See docs/operations.md about the database
  versions           Images that can be started
  halt [reason]      Stop all sending now
  backup             Encrypted backup
  cli <command>      Any server command, for example: cli audit-verify
  restore <file>     Restore a backup from the state folder
  cert <file> <key>  Install a certificate and reload Nginx
  live-worker        Start the process that can send real orders (production only)
H
exit 1;; esac
ENVF=deploy/env/$NAME.env; STATE=$PWD/var/$NAME
own() { if [ "$(id -u)" = 0 ]; then chown -R 1000:1000 "$STATE/state" "$STATE/master.key"; elif [ "$(id -u)" != 1000 ]; then sudo chown -R 1000:1000 "$STATE/state" "$STATE/master.key"; fi; }
if [ "$CMD" = init ]; then
  HOST=${1:?Give the server name, for example trading.example.com}
  [ ! -f "$ENVF" ] || { echo "$ENVF exists already. Nothing changed."; exit 1; }
  umask 077; mkdir -p deploy/env "$STATE"/{state/backups,certs,acme}; rnd() { openssl rand -hex 24; }
  [ -f "$STATE/master.key" ] || openssl rand -base64 32 > "$STATE/master.key"
  PORTS=""; [ "$NAME" = production ] || PORTS=$'HTTP_BIND=8081\nHTTPS_BIND=8444\nPUBLIC_PORT=:8444\nWATCHDOG_PORT=4201'
  cat > "$ENVF" <<EOF
DEPLOY_ENV=$NAME
SITE_HOST=$HOST
APP_ORIGIN=https://$HOST$([ "$NAME" = production ] || echo :8444)
STATE_DIR=$STATE
POSTGRES_PASSWORD=$(rnd)
REDIS_PASSWORD=$(rnd)
INTERNAL_TOKEN=$(rnd)
EMERGENCY_TOKEN=$(rnd)
SETUP_TOKEN=$(openssl rand -hex 8)
$PORTS
EOF
  openssl req -x509 -newkey rsa:2048 -nodes -days 30 -subj "/CN=$HOST" -addext "subjectAltName=DNS:$HOST" -keyout "$STATE/certs/privkey.pem" -out "$STATE/certs/fullchain.pem" 2>/dev/null
  chmod 755 "$STATE/acme" "$STATE/certs"; own
  echo "Ready: $ENVF. Keep a copy of $STATE/master.key in a safe place away from the backups."
  echo "The certificate is temporary and browsers will warn. Install a real one with: ./scripts/server.sh $NAME cert <fullchain.pem> <privkey.pem>"
  exit 0
fi
[ -f "$ENVF" ] || { echo "Run first: ./scripts/server.sh $NAME init <host>"; exit 1; }
VFILE=$STATE/version; export VERSION=${VERSION:-$(cat "$VFILE" 2>/dev/null || echo local)}
dc() { docker compose -p "gat-$NAME" --env-file "$ENVF" "$@"; }
build() { VERSION=$(git rev-parse --short HEAD 2>/dev/null || date +%Y%m%d%H%M); export VERSION; dc build "$@"; }
val() { grep "^$1=" "$ENVF" | cut -d= -f2-; }
case "$CMD" in
  up) [ -f "$VFILE" ] || { build; echo "$VERSION" > "$VFILE"; }; own; dc up -d --wait --wait-timeout 240
      echo "Ready: $(val APP_ORIGIN)"; echo "Owner setup code (first run only): $(val SETUP_TOKEN)" ;;
  down) dc --profile live down ;;
  status) dc ps; curl -s "http://127.0.0.1:$(val WATCHDOG_PORT | grep . || echo 4200)/health" || true; echo ;;
  logs) dc logs --tail 200 "$@" ;;
  update) OLD=$VERSION; dc exec -T api node dist/cli.js backup; build; own; dc up -d --wait --wait-timeout 240 && echo "$VERSION" > "$VFILE"
      dc ps --services | grep -qx worker-live && dc --profile live up -d worker-live
      echo "Running $VERSION. To go back: ./scripts/server.sh $NAME rollback $OLD" ;;
  rollback) export VERSION=${1:?Give a version, see: versions}; docker image inspect "gat/api:$VERSION" >/dev/null; dc up -d --no-build --no-deps --wait api worker watchdog web quant browser; echo "$VERSION" > "$VFILE"; echo "Running $VERSION" ;;
  versions) docker images gat/api --format '{{.Tag}}  {{.CreatedSince}}' ;;
  halt) dc exec -T watchdog node dist/cli.js halt "$@" ;;
  backup) dc exec -T api node dist/cli.js backup ;;
  cli) dc exec api node dist/cli.js "$@" ;;
  restore) F=${1:?Give a file name inside $STATE/state/backups}; dc --profile live stop api worker worker-live 2>/dev/null || true; echo "Waiting for the services to be marked as stopped"; sleep 26
      dc run --rm --no-deps api node dist/cli.js restore "/state/backups/$(basename "$F")"; dc up -d --wait ;;
  cert) install -m 644 "$1" "$STATE/certs/fullchain.pem"; install -m 600 "$2" "$STATE/certs/privkey.pem"; dc exec nginx nginx -t && dc exec nginx nginx -s reload ;;
  live-worker) [ "$NAME" = production ] || { echo "Real orders exist only in production."; exit 1; }
      read -rp 'This starts the process that can send real orders for accounts you enabled in the panel. Type LIVE: ' a; [ "$a" = LIVE ] || exit 1; dc --profile live up -d worker-live ;;
  *) "$0" ;;
esac
