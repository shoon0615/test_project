#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

# 이 스크립트가 생성한 임시 컨테이너만 제거합니다. 사용자 DB에는 연결하지 않습니다.
board_test_container="$(docker run --detach --rm --publish 127.0.0.1::5432 \
  --env POSTGRES_DB=board_test --env POSTGRES_USER=board_test \
  --env POSTGRES_PASSWORD=local-integration-only postgres:17.6)"
trap 'docker rm --force "$board_test_container" >/dev/null 2>&1 || true' EXIT
for board_test_attempt in $(seq 1 30); do
  if docker exec "$board_test_container" pg_isready -U board_test -d board_test >/dev/null 2>&1; then break; fi
  sleep 1
done
board_test_port="$(docker port "$board_test_container" 5432/tcp | sed -n 's/^127\.0\.0\.1://p')"
if [[ ! "$board_test_port" =~ ^[0-9]+$ ]]; then echo '테스트 DB 포트를 확인하지 못했습니다.' >&2; exit 1; fi
export TEST_DATABASE_URL="postgresql://board_test:local-integration-only@127.0.0.1:${board_test_port}/board_test"
# .env의 실제 DB 주소보다 전용 로컬 DB를 우선하며 DIRECT_URL도 명시적으로 덮습니다.
export DATABASE_URL="$TEST_DATABASE_URL"
export DIRECT_URL="$TEST_DATABASE_URL"
npm run db:migrate
docker exec -i "$board_test_container" psql -U board_test -d board_test -v ON_ERROR_STOP=1 < prisma/runtime-permissions.sql
npm run test:database
