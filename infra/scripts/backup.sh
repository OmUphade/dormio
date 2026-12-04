#!/usr/bin/env sh
# Daily PostgreSQL compressed backup with SHA-256 checksum & 14-day retention rotation
set -eu

BACKUP_DIR="${BACKUP_DIR:-/backups}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-14}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_FILE="${BACKUP_DIR}/dormio-${TIMESTAMP}.dump"

mkdir -p "${BACKUP_DIR}"
echo "[backup] Starting pg_dump -> ${OUT_FILE}"
pg_dump --format=custom --compress=9 --no-owner --no-privileges -f "${OUT_FILE}"

sha256sum "${OUT_FILE}" > "${OUT_FILE}.sha256"
echo "[backup] Checksum recorded: $(cat "${OUT_FILE}.sha256")"

if [ -n "${BACKUP_S3_URI:-}" ] && command -v aws >/dev/null 2>&1; then
  ENDPOINT_ARG=""
  if [ -n "${BACKUP_S3_ENDPOINT:-}" ]; then
    ENDPOINT_ARG="--endpoint-url ${BACKUP_S3_ENDPOINT}"
  fi
  aws ${ENDPOINT_ARG} s3 cp "${OUT_FILE}" "${BACKUP_S3_URI}/"
  aws ${ENDPOINT_ARG} s3 cp "${OUT_FILE}.sha256" "${BACKUP_S3_URI}/"
  echo "[backup] Uploaded to off-site object storage: ${BACKUP_S3_URI}"
fi

# Prune local backups older than RETENTION_DAYS
find "${BACKUP_DIR}" -type f -name 'dormio-*.dump*' -mtime +"${RETENTION_DAYS}" -delete
echo "[backup] Completed & pruned backups older than ${RETENTION_DAYS} days."
