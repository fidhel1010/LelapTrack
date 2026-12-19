#!/bin/sh
# Runs in the `backup` service (docker-compose.yml): one pg_dump right away, then one every
# BACKUP_INTERVAL_SECONDS; dumps older than BACKUP_KEEP_DAYS are removed.
# Restore: see "Backup & restore" in README.md.
set -u
: "${PGHOST:?}" "${PGUSER:?}" "${PGDATABASE:?}" "${PGPASSWORD:?}"
interval="${BACKUP_INTERVAL_SECONDS:-86400}"
keep_days="${BACKUP_KEEP_DAYS:-7}"

while true; do
  file="/backups/lelaptrack-$(date +%Y%m%d-%H%M%S).dump"
  # Custom format (-Fc) is compressed and lets pg_restore recreate everything with --clean.
  if pg_dump -Fc -f "$file.partial"; then
    mv "$file.partial" "$file"
    echo "$(date -Iseconds) backup ok: $file ($(du -h "$file" | cut -f1))"
  else
    rm -f "$file.partial"
    echo "$(date -Iseconds) backup FAILED" >&2
  fi
  find /backups -name 'lelaptrack-*.dump' -mtime "+$keep_days" -print -delete
  sleep "$interval"
done
