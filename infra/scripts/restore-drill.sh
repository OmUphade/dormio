#!/usr/bin/env sh
# Non-destructive monthly PostgreSQL restore drill into a temporary scratch database
set -eu

BACKUP_DIR="${BACKUP_DIR:-/backups}"
LATEST_DUMP="${1:-$(ls -1t "${BACKUP_DIR}"/dormio-*.dump 2>/dev/null | head -n 1 || true)}"

if [ -z "${LATEST_DUMP}" ] || [ ! -f "${LATEST_DUMP}" ]; then
  echo "✗ Restore drill skipped/failed: no dump file found in ${BACKUP_DIR}." >&2
  exit 1
fi

if [ -f "${LATEST_DUMP}.sha256" ]; then
  sha256sum -c "${LATEST_DUMP}.sha256"
fi

DRILL_DB="dormio_restore_drill_$(date +%s)"
echo "[restore-drill] Creating scratch DB ${DRILL_DB} and restoring ${LATEST_DUMP}"
createdb "${DRILL_DB}"
trap 'dropdb --if-exists "${DRILL_DB}"' EXIT

pg_restore --no-owner --no-privileges -d "${DRILL_DB}" "${LATEST_DUMP}"
ROW_CHECK="$(psql -t -A -d "${DRILL_DB}" -c "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public';")"
echo "✓ Restore drill succeeded: ${ROW_CHECK} public tables verified in ${DRILL_DB}."
