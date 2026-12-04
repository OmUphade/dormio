#!/usr/bin/env sh
# Simple uptime check for Dormio /health, /ready, and web root (run every 5 min via cron or GitHub Actions)
set -eu

BASE_URL="${1:-http://127.0.0.1}"

check_url() {
  local url="$1"
  local code
  code="$(curl -fsS -o /dev/null -w "%{http_code}" --max-time 10 "${url}" || echo "000")"
  if [ "${code}" != "200" ]; then
    echo "✗ Uptime check FAILED for ${url} (HTTP ${code})" >&2
    if [ -n "${UPTIME_ALERT_WEBHOOK:-}" ]; then
      curl -fsS -X POST -H "Content-Type: application/json" \
        -d "{\"text\":\"Dormio uptime alert: ${url} returned HTTP ${code}\"}" \
        "${UPTIME_ALERT_WEBHOOK}" >/dev/null 2>&1 || true
    fi
    exit 1
  fi
  echo "✓ ${url} -> HTTP ${code}"
}

check_url "${BASE_URL}/"
check_url "${BASE_URL}/health"
check_url "${BASE_URL}/ready"
echo "All Dormio uptime probes healthy."
