#!/usr/bin/env bash
# Mogger Games on a server:  ./games.sh setup | update | logs | restart | stop
set -euo pipefail
cd "$(dirname "$0")"
say() { printf '\n\033[1m%s\033[0m\n' "$*"; }
die() { printf '\n\033[31m%s\033[0m\n' "$*" >&2; exit 1; }
have() { [ -f .env ] && grep -qE "^$1=.+" .env; }
value() { sed -n "s/^$1=//p" .env | tail -1; }
put() { local tmp; tmp=$(mktemp ./.env.XXXXXX); { [ -f .env ] && grep -v "^$1=" .env || true; printf '%s=%s\n' "$1" "$2"; } > "$tmp"; chmod 600 "$tmp"; mv "$tmp" .env; }

need() {
  command -v docker >/dev/null || die "Docker is missing. Install it first: https://docs.docker.com/engine/install/debian/"
  docker compose version >/dev/null 2>&1 || die "The Docker compose plugin is missing: sudo apt install docker-compose-plugin"
  docker info >/dev/null 2>&1 || die "Docker does not answer. Run this as root, or with sudo."
}
start() {
  say "Building and starting"
  docker compose up -d --build --remove-orphans
  docker image prune -f >/dev/null || true
  local url; url="https://$(value DOMAIN)"
  say "Waiting for $url"
  for _ in $(seq 1 45); do
    if curl -fsS -m 5 "$url/health" >/dev/null 2>&1; then
      say "Ready: $url"
      docker compose logs games --no-log-prefix --tail 5
      return
    fi
    sleep 2
  done
  docker compose logs --tail 15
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
  if ! docker compose ps --status running --services 2>/dev/null | grep -qx web && command -v ss >/dev/null; then
    local busy; busy=$(ss -Hltn '( sport = :80 or sport = :443 )' | awk '{print $4}' | sort -u)
    [ -z "$busy" ] || die "Something else already uses port 80 or 443: $busy. Stop it first, or put this app behind it (see the README)."
  fi
  start
  cat <<TXT

Last step, in @BotFather:
  /mybots > your bot > Bot Settings > Configure Mini App > Enable Mini App
  and send this address:  https://$(value DOMAIN)
Optional, to share tables in any chat: Bot Settings > Inline Mode > Turn on
TXT
}
case "${1:-setup}" in
  setup) setup ;;
  update) need; have BOT_TOKEN || die "Run ./games.sh setup first."; git pull --ff-only; start ;;
  restart) need; start ;;
  logs) docker compose logs -f --tail 80 games ;;
  stop) docker compose down ;;
  *) die "Use: ./games.sh setup | update | logs | restart | stop" ;;
esac
