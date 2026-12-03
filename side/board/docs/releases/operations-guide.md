# v10.4 · 운영과 복구

운영에서는 “문제가 생겼는지 확인하고, 원인을 좁히고, 복구하는 순서”가 필요합니다. 현재 앱은 Vercel, DB는 Supabase PostgreSQL입니다.

## 먼저 확인할 것

```bash
curl --fail https://side-board.vercel.app/api/health
```

- `200 {"status":"ok"}`: 앱과 DB가 응답했습니다. 모든 기능의 정상 동작을 보장하는 검사는 아닙니다.
- `503`: 응답의 `requestId`로 Vercel Runtime Logs의 `health_check_failed`를 찾습니다. DB 상태·환경 변수·최근 배포를 확인합니다.
- 로그인 `429`: 5분 동안 계정별 10회 또는 출처별 제한에 걸렸습니다. `Retry-After` 초 뒤 재시도합니다.
- 인증 `503`: `auth_limit_unavailable` 로그를 확인합니다. migration과 앱 DB 역할의 `RequestLimit` 권한을 먼저 확인합니다.

로그에 비밀번호·쿠키·DB 주소·게시글 본문을 추가하지 않습니다. 현재 구조화 로그는 위 이벤트와 scope 또는 요청 ID만 남깁니다. 오류 알림 서비스와 주기적인 외부 health 감시는 별도 설정이 필요하며, 현재 자동 알림이 켜졌다는 뜻은 아닙니다.

인증 제한은 DB에서 공동 집계하므로 여러 서버에서도 유지됩니다. JSON 개발 모드는 프로세스 메모리를 사용합니다. Vercel 외 프록시에 배포할 때는 신뢰할 IP 전달 규칙을 따로 설계해야 합니다. 같은 IP를 공유하는 사용자는 출처 제한도 공유합니다.

## 배포 후 직접 검증

```bash
# side/board에서 실행. 전용 임시 회원과 글을 생성한 뒤 해당 데이터만 삭제합니다.
npm run verify:deployment -- https://side-board.vercel.app
```

로컬 DB 주소가 운영 앱과 같아야 합니다. 관리자 검증은 로컬 `.env.local`에 운영 관리자 두 변수가 있을 때 실행하며, 없으면 `PENDING`으로 표시합니다. 비밀 값과 브라우저 저장 상태는 결과물로 남기지 않습니다. 이 명령은 운영에 임시 데이터를 쓰므로 일반 CI에서는 실행하지 않습니다.

## 만료 데이터 정리

```bash
npm run db:prune
```

연결된 DB의 만료 회원/관리자 세션과 만료 인증 제한 행만 삭제합니다. 유효 세션과 회원·게시글은 삭제하지 않습니다. 운영 작업 전 대상 환경을 확인하고 실행합니다. 주기 실행이 필요하면 운영 작업 서버에서 하루 1회 예약하고 실패 알림을 연결합니다. 현재 저장소에 운영 예약 작업이나 DB 비밀번호를 넣지 않습니다.

## 백업과 복원

1. Supabase의 Database → Backups에서 현재 요금제가 제공하는 자동 백업 주기와 보존 기간을 확인합니다. 이번 작업에서 유료 백업/PITR을 활성화하지 않습니다.
2. 자체 백업이 필요하면 DB 접속 설정을 권한 `0600`의 `~/.pg_service.conf`와 `~/.pgpass`에 두고, CA 검증과 최소 권한을 적용합니다. 비밀번호가 포함된 주소를 명령 인자로 넘기지 않습니다.
3. 다음처럼 private `board` 스키마를 덤프합니다. 실제 비밀은 서비스 설정에서 읽습니다.

```bash
umask 077
PGSERVICE=board_backup pg_dump --schema=board --format=custom \
  --no-owner --no-acl --file=board-backup.dump
```

백업에는 회원 암호 해시·세션 정보가 포함됩니다. 암호화된 제한 접근 저장소에 보관하고, 예를 들어 매일 1회·7일 보관처럼 주기와 삭제 정책을 명시합니다. 이 정책은 제안이며 운영 스케줄 설정 완료를 의미하지 않습니다.

복원은 **새 DB에 먼저** 실행합니다. 역할 `board_runtime`을 준비한 뒤 `pg_restore --no-owner --no-acl --exit-on-error`로 복원하고, `prisma/runtime-permissions.sql`로 권한을 적용합니다. 회원·게시글 수, 최신 데이터 시각, 앱 전용 DB 연결과 핵심 기능을 확인한 뒤 전환합니다. `board` 덤프는 Supabase 프로젝트 전체(Auth/Storage 포함)의 백업이 아닙니다.

CI의 `scripts/test-database.sh`는 운영과 무관한 임시 DB에서 migration → 회귀 검사 → pg_dump → 다른 PostgreSQL로 복원 → 검증용 데이터 확인을 수행합니다. 운영 백업 파일을 복원한 결과나 실제 복구 소요 시간을 측정한 결과와는 구분합니다.

## 앱 롤백과 DB 복원은 다릅니다

| 상황                           | 대응                                                           |
| ------------------------------ | -------------------------------------------------------------- |
| 새 화면/API 코드에 문제        | Vercel에서 직전 검증된 Production 배포로 Rollback              |
| 새 schema와 이전 코드가 호환됨 | 앱만 롤백하고 추가 테이블은 보존                               |
| DB 데이터 손실/오염            | 쓰기를 멈추고 백업 시점과 손실 범위를 확인한 뒤 별도 DB에 복원 |

이번 `RequestLimit` migration은 테이블 추가이므로 이전 앱이 있어도 기존 데이터는 유지됩니다. 자동 down migration이나 운영 DB 전체 복원은 하지 않습니다. Vercel Rollback 이후 자동 도메인 배정 상태도 확인하고, 수정 버전은 검증 후 Promote합니다.

참고: [Supabase 백업](https://supabase.com/docs/guides/platform/backups), [Vercel 롤백](https://vercel.com/docs/deployments/rollback-production-deployment), [Vercel 요청 헤더](https://vercel.com/docs/headers/request-headers).
