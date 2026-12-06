#!/usr/bin/env sh
set -eu

timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p backups
docker compose exec -T db pg_dump -U "${POSTGRES_USER:-pratiguide}" -d "${POSTGRES_DB:-pratiguide}" -Fc > "backups/pratiguide-${timestamp}.dump"
docker run --rm \
  -v pratiguide_media-data:/source:ro \
  -v "$(pwd)/backups:/backup" \
  alpine:3.21 \
  tar -czf "/backup/media-${timestamp}.tar.gz" -C /source .
echo "Backup created: backups/pratiguide-${timestamp}.dump"
