#!/usr/bin/env bash
# Mogger Games on a server:  ./games.sh setup | update | owner ID | boost ID | logs | restart | stop
set -euo pipefail
cd "$(dirname "$0")"
APP=mogger-games WEB=mogger-games-web NET=mogger-games-net
NEW=feature/all-games # the branch that gets everything as soon as it is finished
say() { printf '\n\033[1m%s\033[0m\n' "$*"; }
die() { printf '\n\033[31m%s\033[0m\n' "$*" >&2; exit 1; }
have() { [ -f .env ] && grep -qE "^$1=.+" .env; }
value() { sed -n "s/^$1=//p" .env | tail -1; }
put() { local tmp; tmp=$(mktemp ./.env.XXXXXX); { [ -f .env ] && grep -v "^$1=" .env || true; printf '%s=%s\n' "$1" "$2"; } > "$tmp"; chmod 600 "$tmp"; mv "$tmp" .env; }

need() {
  command -v docker >/dev/null || die "Docker is missing. Install it first: https://docs.docker.com/engine/install/debian/"
  command -v curl >/dev/null || die "curl is missing: apt install -y curl"
  docker info >/dev/null 2>&1 || die "Docker does not answer. Run this as root, or with sudo."
}
boosted() { # said after every start, so that nobody has to guess
  local ids; if grep -q "^BOOST_IDS=" .env; then ids=$(value BOOST_IDS); else ids=$(value OWNER_ID); fi
  if [ -z "$ids" ]; then say "Boost in No Respawn is off. To turn it on: ./games.sh boost YOUR_ID"; return; fi
  local one list=(); for one in ${ids//,/ }; do list+=("...${one: -4}"); done
  say "No Respawn: ${list[*]} can switch the boost on and off, in the app under Profile or in the match under the small map. It starts switched off"
}
version() { # which version runs, and whether there is a newer one somewhere else: on another branch "Already up to date" is only half the truth
  local here more; here=$(git branch --show-current 2>/dev/null || true); [ -n "$here" ] || return 0
  say "Version $(git log -1 --format='%h of %cd' --date=format:'%d %b %Y') on the branch $here"
  if [ "$here" != "$NEW" ] && git fetch -q origin "$NEW" 2>/dev/null; then
    more=$(git rev-list --count HEAD..FETCH_HEAD); [ "$more" = 0 ] || say "The branch $NEW is newer ($more changes). To get it: git switch $NEW && ./games.sh update"
  fi
}
running() { [ -n "$(docker ps -q -f "name=^$1\$")" ]; }
start() {
  say "Building, this takes a minute or two the first time"
  docker build -t "$APP" .
  docker network inspect "$NET" >/dev/null 2>&1 || docker network create "$NET" >/dev/null
  local keep=(--restart unless-stopped --network "$NET" --log-opt max-size=5m --log-opt max-file=2) port=()
  have LOCAL_PORT && port=(-p "127.0.0.1:$(value LOCAL_PORT):8080")
  say "Starting"
  docker stop -t 10 "$APP" >/dev/null 2>&1 || true # lets it save the games that are running
  docker rm -f "$APP" >/dev/null 2>&1 || true
  docker run -d --name "$APP" "${keep[@]}" "${port[@]}" --network-alias games --env-file .env -e "APP_URL=https://$(value DOMAIN)" -v "$APP:/data" "$APP" >/dev/null
  # The web server gets and renews the HTTPS certificate by itself.
  docker rm -f "$WEB" >/dev/null 2>&1 || true
  if ! have LOCAL_PORT; then
    docker run -d --name "$WEB" "${keep[@]}" -p 80:80 -p 443:443 -e "DOMAIN=$(value DOMAIN)" -v "$PWD/Caddyfile:/etc/caddy/Caddyfile:ro" -v "$WEB:/data" caddy:2-alpine >/dev/null
  fi
  docker image prune -f >/dev/null || true
  local url; url="https://$(value DOMAIN)"
  say "Waiting for $url"
  for _ in $(seq 1 45); do
    if curl -fsS -m 5 "$url/health" >/dev/null 2>&1; then
      say "Ready: $url"
      docker logs --tail 5 "$APP"
      version
      boosted
      return
    fi
    sleep 2
  done
  docker logs --tail 8 "$APP" || true
  have LOCAL_PORT || docker logs --tail 8 "$WEB" || true
  die "The address does not answer yet. Check that ports 80 and 443 are open in the firewall of your VPS provider, then run ./games.sh restart"
}
setup() {
  need
  if ! have BOT_TOKEN; then
    say "Bot token from @BotFather (nothing shows while you paste, that is normal)"
    local token; read -rsp "Token: " token; echo
    [[ "$token" =~ ^[0-9]+:[A-Za-z0-9_-]{30,}$ ]] || die "That does not look like a bot token."
    put BOT_TOKEN "$token"
  fi
  if ! have DOMAIN; then
    local ip auto domain
    ip=$(curl -4fsS -m 8 https://api.ipify.org || curl -4fsS -m 8 https://ifconfig.me || true)
    auto=${ip:+${ip//./-}.sslip.io}
    say "Address of the app. Your own domain, or press Enter for the free one"
    read -rp "Domain [${auto}]: " domain
    domain=${domain:-$auto}; domain=${domain#https://}; domain=${domain%%/*}
    [[ "$domain" =~ ^[A-Za-z0-9.-]+\.[A-Za-z]{2,}$ ]] || die "That is not a domain."
    put DOMAIN "$domain"
  fi
  if ! have LOCAL_PORT && ! running "$WEB" && command -v ss >/dev/null; then
    local busy; busy=$(ss -Hltn '( sport = :80 or sport = :443 )' | awk '{print $4}' | sort -u)
    [ -z "$busy" ] || die "Something else already uses port 80 or 443: $busy. Stop it first, or put this app behind it (see the README)."
  fi
  start
  cat <<TXT

Last step, in @BotFather:
  /mybots > your bot > Bot Settings > Configure Mini App > Enable Mini App
  and send this address:  https://$(value DOMAIN)
To play Uno in the group chat itself: Bot Settings > Inline Mode > Turn on
Then send your bot /start once, it makes its card stickers
TXT
}
case "${1:-setup}" in
  setup) setup ;;
  update) need; have BOT_TOKEN || die "Run ./games.sh setup first."; git pull --ff-only; start ;;
  owner) need; have BOT_TOKEN || die "Run ./games.sh setup first."; [[ "${2:-}" =~ ^[0-9]{5,15}$ ]] || die "Send /id to your bot, then use: ./games.sh owner YOUR_ID"; put OWNER_ID "$2"; start ;;
  boost) need; have BOT_TOKEN || die "Run ./games.sh setup first."; ids="${*:2}"; [[ "$ids" =~ ^(off|[0-9]{5,15}( [0-9]{5,15})*)$ ]] || die "Use: ./games.sh boost ID   (several IDs with spaces between them, or off)"
    [ "$ids" = off ] && ids=""; put BOOST_IDS "${ids// /,}"; start ;;
  restart) need; start ;;
  logs) docker logs -f --tail 80 "$APP" ;;
  stop) docker rm -f "$WEB" >/dev/null 2>&1 || true; docker stop -t 10 "$APP"; docker rm "$APP" >/dev/null; echo "Stopped. Results are kept." ;;
  *) die "Use: ./games.sh setup | update | owner ID | boost ID | logs | restart | stop" ;;
esac
