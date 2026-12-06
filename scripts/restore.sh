#!/usr/bin/env sh
set -eu

database_dump="${1:?Usage: ./scripts/restore.sh path/to/database.dump [path/to/media.tar.gz]}"
media_archive="${2:-}"

docker compose stop app
docker compose exec -T db dropdb --if-exists --force -U "${POSTGRES_USER:-pratiguide}" "${POSTGRES_DB:-pratiguide}"
docker compose exec -T db createdb -U "${POSTGRES_USER:-pratiguide}" "${POSTGRES_DB:-pratiguide}"
docker compose exec -T db pg_restore -U "${POSTGRES_USER:-pratiguide}" -d "${POSTGRES_DB:-pratiguide}" < "$database_dump"

if [ -n "$media_archive" ]; then
  docker run --rm \
    -v pratiguide_media-data:/target \
    -v "$(pwd):/workspace:ro" \
    alpine:3.21 \
    sh -c "rm -rf /target/* && tar -xzf /workspace/$media_archive -C /target"
fi

docker compose start app
echo "Restore completed"
