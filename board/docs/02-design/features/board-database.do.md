# board-database Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** 기존 API·인증을 유지하면서 Prisma/PostgreSQL 저장을 선택할 수 있게 하고 이관·검증 절차를 제공한다.
**Architecture:** 서버 전용 DB 도구와 domain 저장소를 분리한다. 기존 JSON/file 모드를 유지하고 명시적 설정으로 모든 저장소를 DB로 함께 전환한다.
**Tech Stack:** Next.js 16, Prisma 7, PostgreSQL 17, pg, 기존 node:test/Playwright.
**Spec:** [승인된 설계](board-database.design.md). 2026-12-02 사용자 승인.

## Global Constraints

- 사용자 db.json과 외부 bkit 사본을 변경하지 않는다. 기존 Supabase public.notes와 관리 스키마를 건드리지 않는다.
- 전용 board 스키마와 서버 비밀. 실패 시 JSON으로 자동 fallback하지 않는다.
- 현재 feature 브랜치에서 직접 실행한다. 사용자 요청 없는 commit/push는 하지 않는다.
- 실제 원격 Prisma 연결은 로컬 DB 비밀 설정이 필요하다. MCP 연결과 구분한다.

## Review Focus

- DB 선택 시 주소 누락·오류가 비밀을 노출하지 않고 즉시 실패하는가.
- 검색어의 SQL wildcard와 한영 혼합 정렬이 계약을 지키는가.
- 숨김·수정·삭제 경쟁과 운영 이력 저장 실패가 부분 갱신을 남기지 않는가.
- 기존 파일의 계정명·해시·미연결 작성자·이관 재실행 충돌을 보존하는가.
- 파일 모드의 기존 브라우저 흐름과 DB 모드의 실제 HTTP 흐름이 모두 유지되는가.

### Task 1: DB 연결 기반과 스키마

Files: `prisma/schema.prisma`, `prisma.config.ts`, `src/common/server/database.ts`, `src/config/{env-schema,server}.ts`, `tests/database-config.spec.ts`, `scripts/check-database.ts`.
Interfaces: `parseServerEnvironment()` adds BOARD_STORAGE=json|postgres, DATABASE_URL; `createDatabase(url)` returns PrismaClient; domain `getDatabase()` supplies validated config.

- [ ] DB 모드 주소 누락·비밀 비노출·기본 JSON 모드 실패 테스트 작성 및 Red 확인.
- [ ] 고정 Prisma/pg 의존성, schema·migration, 연결 팩토리와 health 명령 구현.
- [ ] 설정 테스트·schema validate/generate·실제 격리 PostgreSQL migration 검증.

### Task 2: 게시글·운영 DB 저장소

Files: `src/domain/posts/server/{repository,postgres-repository,moderation}.ts`, `src/features/admin-posts/server/list-admin-posts.ts`, `tests/database.spec.ts`.
Interfaces: DB repository supplies list/find/create/update/remove/moderate and paginated admin query; trusted actorId passed into mutation; DTO schemas unchanged.

- [ ] 실제 DB 테스트에서 공개 경계·검색 문자·페이지·revision 충돌·실패 rollback·이력 보존의 Red 확인.
- [ ] SQL 조건 검색/정렬/페이징, 조건부 변경과 이력 트랜잭션 구현.
- [ ] 두 연결 경쟁·비소유자 차단과 기존 공개 계약 검증.

### Task 3: 회원·세션 DB 영속화

Files: `src/domain/auth/server/{member-session,admin-session,postgres-auth}.ts`, DB 테스트.
Interfaces: account insert/read; session insert/read/delete; 기존 쿠키·scrypt 구현과 수명 유지.

- [ ] 중복 회원·만료·폐기·두 연결 세션 재사용 테스트 Red 확인.
- [ ] 기존 인증에 DB 저장 분기 연결. 파일 모드 유지.
- [ ] DB 테스트와 기존 HTTP/브라우저 인증 회귀 실행.

### Task 4: 이관·복구·문서와 최종 검증

Files: `scripts/import-data.ts`, domain import module, 이관 테스트, README/notes, bkit analysis/report.
Interfaces: dry-run 기본, 명시적 대상·apply 입력, fingerprint와 batch ledger, 충돌 시 원자적 실패.

- [ ] ID/해시/시각 보존·미연결 작성자 거부·중복 batch·다른 내용 동일 ID 실패 테스트 Red 확인.
- [ ] read-only 원본 처리와 dry-run/apply/검증 CLI 구현.
- [ ] typecheck/lint/build/HTTP/Playwright/DB 테스트, 별도 코드 리뷰, 실제 결과와 제한 기록.

## 실행 기록

- 사용자 설계 승인 확인. Supabase ACTIVE_HEALTHY, 기존 public.notes와 관리 테이블 확인. ko-KR-x-icu collation 존재.
- Docker 소켓 기본 접근은 거부됐으나 권한 있는 읽기 확인에서 Docker 29.10.1-1 사용 가능.
- Ruling: 사용자 요청에 따라 이번 구현은 현재 feature 브랜치에서 직접 수행하고 commit/push는 하지 않는다. 계획의 통상 commit 단계보다 사용자 범위가 우선한다.

## 검증 후 실행 원장

- Task1: 로컬 연결 기반·schema/migration·환경/TLS 검증 구현. db:validate/typecheck/lint 통과. 원격 URL 설정은 대기.
- Task2: 게시글·운영 SQL 저장소 구현. 두 연결 revision 충돌·rollback·공개 경계·공백 필터·ko 정렬 검증 통과.
- Task3: 회원·세션 DB 저장 구현. 중복·만료·폐기·두 Next 서버 공유 세션과 브라우저 인증 검증 통과.
- Task4: dry-run/백업/apply·원본 보존·fingerprint 충돌 도구 구현과 fixture 검증. 실제 Supabase 이관·백업 복원은 미수행.
- Final review: 별도 에이전트의 Important3(TLS, 세션 변경 fingerprint, JS/SQL trim 차이)를 모두 Red→Green으로 수정. 보류한 minor 없음.
- Ruling: 원격 연결 비밀 없이 원격 migration 이력을 MCP SQL로 대신 만들지 않는다. Prisma 적용 이력을 하나로 유지하기 위해 원격 연결/이관은 대기한다. 비용은 실제 Supabase 전환 완료가 다음 작업으로 남는 것이다.
- Ruling: 변경된 세션 원본의 재이관은 자동 병합하지 않고 기존 ID 충돌로 명시적 실패한다. 잘못된 자동 병합보다 데이터 보존을 우선하며 최종 원본 동결·대조가 필요하다.
- Verification: npm test(기본 Turbopack 빌드+HTTP3), Playwright20, 새 격리 PostgreSQL9, schema validate/typecheck/lint/변경 파일 Prettier/공백 검사 통과.
- 미수행: 실제 Supabase Prisma 연결·원격 migration/권한 적용·사용자 원본 apply/백업 복원·배포·commit/push. bkit Report/전체 완료 미처리.

## 실제 Supabase 연결 후 추가 원장

- 사용자 CA 인증서로 클라이언트 TLS 인증 확인. pooler 뒤 DB의 pg_stat_ssl은 클라이언트→pooler TLS 증거로 사용하지 않고 Node TLS stream의 encrypted/authorized를 확인했다.
- Prisma migration 실제 적용, 앱 전용 로그인 역할과 board_runtime 권한 분리. schema CREATE·역할 생성·RLS 우회 불가 확인.
- public에 생성된 자체 migration 이력을 board로 이동·공개 역할 접근 해제하고 CLI schema=board 강제. 재실행 시 pending migration 없음 확인. 기존 사용자 public 데이터는 변경하지 않았다.
- 실제 사용자 원본 백업/apply 후 ID·작성자·시각·해시·세션·건수 대조, source fingerprint 불변, 동일 원본 재적용 skip 확인.
- 실제 백업을 새 임시 PostgreSQL에 복원하고 원본 fingerprint·회원 해시·건수 확인, 해당 컨테이너만 제거.
- 실제 Supabase 브라우저→Next API→Prisma 가입·글 CRUD·두 Next 서버 세션 검증 통과. fixture 정리 후 게시글15·회원2 유지.
- 별도 최종 연결 리뷰: Critical/Important 없음, 환경 테스트 부모 BOARD_* 격리와 유효 dry-run 대조 보완.

- 최종 순차 검증: 격리 DB9·HTTP3 통과. 동시 실행 시간 초과는 별도로 남기고 순차 통과를 확인했다. 원본 batch 재대조 후 로컬 BOARD_STORAGE=postgres 전환.
