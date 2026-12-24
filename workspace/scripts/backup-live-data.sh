#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "\${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ -z "\${AUTOMARKET_BACKUP_KEY:-}" || \${#AUTOMARKET_BACKUP_KEY} -lt 32 ]]; then
  echo "FAIL AUTOMARKET_BACKUP_KEY must contain at least 32 characters; no service was stopped." >&2
  exit 1
fi
if ! command -v docker >/dev/null 2>&1; then
  echo "FAIL Docker CLI is required; no service was stopped." >&2
  exit 1
fi

docker compose config --quiet
running_services="$(docker compose ps --status running --services)"
app_was_running=0
if grep -Fxq 'automarket' <<< "$running_services"; then app_was_running=1; fi

restart_app() {
  local result=$?
  trap - EXIT
  if (( app_was_running )); then
    if docker compose start automarket; then
      echo "PASS AutoMarket service restarted after live-data backup."
    else
      echo "FAIL backup finished but AutoMarket could not be restarted; run: docker compose start automarket" >&2
      result=1
    fi
  fi
  exit "$result"
}
trap restart_app EXIT

if (( app_was_running )); then docker compose stop --timeout 30 automarket; fi
docker compose --profile backup run --rm automarket-backup
echo "PASS encrypted live-data backup completed."
