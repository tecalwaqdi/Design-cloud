#!/usr/bin/env bash
# Publishes the platform on a new Ubuntu or Debian server with one command, run as root:
#   bash install.sh [host name]
# Without a name it uses <server address>.sslip.io, a free public name that already points to the server.
# Safe to run again: settings, keys and data are kept. Real trading stays off.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run as root: sudo bash install.sh"; exit 1; }
REPO=${REPO:-https://github.com/tecalwaqdi/Design-cloud}; BRANCH=${BRANCH:-claude/elegant-fermi-n2w5xb}; DIR=${DIR:-/opt/global-ai-trading}
APP=$DIR/global-ai-trading; LE=$APP/var/production/letsencrypt
say() { printf '\n== %s\n' "$*"; }

say "Checking the server"
MEM=$(awk '/MemTotal/{print int($2/1024)}' /proc/meminfo); [ "$MEM" -ge 1800 ] || { echo "This server has $MEM MB of memory. At least 2 GB is needed, 4 GB is better."; exit 1; }
if ! command -v docker >/dev/null || ! docker compose version >/dev/null 2>&1; then
  say "Installing Docker"; export DEBIAN_FRONTEND=noninteractive
  command -v curl >/dev/null || { apt-get update -qq; apt-get install -y -qq curl ca-certificates; }
  curl -fsSL https://get.docker.com -o /tmp/get-docker.sh; sh /tmp/get-docker.sh
fi
for p in git curl openssl crontab; do command -v "$p" >/dev/null || { apt-get update -qq; apt-get install -y -qq git curl openssl cron; break; }; done
if [ "$MEM" -lt 3800 ] && [ -z "$(swapon --noheadings --show)" ]; then
  say "Adding 3 GB of swap for the build"; fallocate -l 3G /swapfile; chmod 600 /swapfile; mkswap /swapfile >/dev/null; swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

say "Getting the code"
if [ -d "$DIR/.git" ]; then git -C "$DIR" fetch -q origin "$BRANCH"; git -C "$DIR" merge -q --ff-only FETCH_HEAD; else git clone -q --branch "$BRANCH" --single-branch "$REPO" "$DIR"; fi
cd "$APP"

ENVF=deploy/env/production.env
if [ ! -f "$ENVF" ]; then
  HOST=${1:-}
  if [ -z "$HOST" ]; then IP=$(curl -4fsS https://api.ipify.org); [[ $IP =~ ^[0-9.]+$ ]] || { echo "Could not find the public address. Give a host name."; exit 1; }; HOST=${IP//./-}.sslip.io; fi
  ./scripts/server.sh production init "$HOST" >/dev/null
fi
HOST=$(grep ^SITE_HOST= "$ENVF" | cut -d= -f2-)
if command -v ufw >/dev/null && ufw status | grep -q 'Status: active'; then ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; fi

# A first run that stopped half way has no running api, and simply starts again.
if docker compose -p gat-production --env-file "$ENVF" ps --status running --services 2>/dev/null | grep -qx api; then say "Updating"; ./scripts/server.sh production update; else say "Building and starting. The first time takes several minutes"; ./scripts/server.sh production up >/dev/null; fi

say "HTTPS certificate for $HOST"
cat > var/production/renew.sh <<R
#!/usr/bin/env bash
# Written by install.sh. Asks for or renews the certificate, and installs it only when it changed.
set -euo pipefail
cd "$APP"; mkdir -p "$LE"
docker run --rm ${CERTBOT_DOCKER_ARGS:-} -v "$LE:/etc/letsencrypt" -v "$APP/var/production/acme:/acme" certbot/certbot:latest certonly --non-interactive --agree-tos --register-unsafely-without-email --keep-until-expiring --webroot -w /acme --cert-name site -d "$HOST" ${CERTBOT_ARGS:-}
cmp -s "$LE/live/site/fullchain.pem" var/production/certs/fullchain.pem || ./scripts/server.sh production cert "$LE/live/site/fullchain.pem" "$LE/live/site/privkey.pem"
R
chmod 700 var/production/renew.sh
if var/production/renew.sh; then CERT=ok; else CERT=; fi
(crontab -l 2>/dev/null | grep -v "$APP/var/production/renew.sh" || true; echo "17 4 * * * $APP/var/production/renew.sh >> $APP/var/production/renew.log 2>&1") | crontab -

say "Done"
echo "Address:           https://$HOST"
echo "Owner setup code:  $(grep ^SETUP_TOKEN= "$ENVF" | cut -d= -f2-)   (first run only, do not share it)"
echo "Copy to a safe place away from this server: $APP/var/production/master.key"
[ -n "$CERT" ] || echo "NOTE: no trusted certificate yet, so the browser will warn. Open ports 80 and 443 at your provider, check that $HOST points here, then run: $APP/var/production/renew.sh"
