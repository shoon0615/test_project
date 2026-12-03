# board-database · v9 DB 전환 설계

작성일: 2026-12-02. 상태: 사용자 승인 후 구현·실제 Supabase 연결·이관·복원 검증 완료. 최신 보완은 v9.6이며 상세 결과는 README와 검증 보고서를 확인합니다.

## 1. 목표와 확정 사항

Prisma + Supabase PostgreSQL로 게시글·회원·세션·운영 이력을 저장한다. 사용자는 **기존 인증을 유지하고 서버 저장소를 Prisma로 교체**하며 **기존 Supabase 프로젝트를 확인 후 재사용**하는 접근을 선택했다. 서울 리전 프로젝트에 재개 요청을 보냈고 최초 확인 상태는 COMING_UP이다. 이후 ACTIVE_HEALTHY를 확인하고 기존 public.notes 및 관리 테이블을 읽기 전용으로 조사했다. 기존 데이터는 변경하지 않았다.

이번 변경은 데이터 저장 기술의 전환이다. 기존 FO·BO 화면, 로그인 ID와 표시 이름의 구분, 작성자 권한, 관리자 운영 권한, URL·HTTP 상태·공개 DTO를 유지한다. Spring Boot/PostgreSQL, Docker PostgreSQL/NestJS 연결은 이후 별도 단계로 남긴다.

## 2. 접근 방식과 선택 이유

선택한 방식은 Next.js의 서버 인증·API를 유지하고 DB 저장소를 교체하는 것이다. Supabase Auth/Data API까지 동시에 도입하는 대안보다 변경 범위가 작고 기존 회원 해시 및 쿠키 계약을 보존하기 쉽다. 이후 별도 백엔드 API와 비교할 공통 기준이 된다. 관리자 권한 세분화, 새 UI, 전역 상태 도구, Supabase Storage/Realtime는 범위에 포함하지 않는다.

참고한 [Bulletproof React](https://github.com/alan2207/bulletproof-react/tree/master/apps/nextjs-app/src)의 기능별 API·Query 옵션·공통 요청·환경 검증 책임을 현재 구조에 맞게 적용한다. [HEROPY 글](https://www.heropy.dev/p/bCffI2)의 용어→흐름→설정→실습 설명을 README/notes에 적용한다. 설치는 공식 버전별 문서를 확인한 Prisma 7 계열을 우선 후보로 하되 CLI·Client·adapter의 동일 호환 버전을 실제 registry와 engines에서 확인하고 정확한 버전·lockfile로 고정한다. RC·메이저 자동 이동은 피한다.

## 3. 요청 흐름과 파일 책임

브라우저 FO/BO → 기존 Next.js Route Handler/서버 화면 → domain 정책·저장소 → 서버 전용 Prisma Client → Supabase PostgreSQL.

| 위치                                         | 책임                                                                      |
| -------------------------------------------- | ------------------------------------------------------------------------- |
| `prisma/schema.prisma`, `prisma/migrations/` | 앱 전용 스키마·제약과 적용 이력                                           |
| `prisma.config.ts`                           | CLI용 migration 주소·schema 경로                                          |
| `src/generated/prisma/`                      | 생성 코드. Git·직접 lint 제외                                             |
| `src/common/server/database.ts`              | 업무/설정 모듈에 의존하지 않는 Prisma/pg 연결 생성과 개발 인스턴스 재사용 |
| `src/config/env-schema.ts`, `server.ts`      | 서버 DB 환경 검증, 오류에 변수명만 표시                                   |
| `src/domain/posts/server/`                   | DTO 매핑, 공개/운영 조회, 조건부 변경·트랜잭션                            |
| `src/domain/auth/server/`                    | scrypt 인증 유지, DB 계정·세션 저장과 쿠키 처리                           |
| `src/features/admin-posts/server/`           | UI 조회 조건을 domain 조회 계약에 매핑                                    |
| `scripts/`                                   | CLI 이관·dry-run·검증. 클라이언트 번들과 분리                             |

common이 config를 import하지 못하는 현재 ESLint 경계를 유지한다. 검증된 연결 설정은 domain의 조합 지점에서 common 연결 팩토리에 전달한다. 공통 DB 도구가 사용자·게시글을 알지 못하게 한다. 업무 정책이 Prisma 생성 모델을 브라우저에 노출하지 않는다.

## 4. 데이터 모델

전용 비노출 스키마 `board`를 제안한다. 기존 스키마 충돌 시 구현자가 사용하지 않는 별도 이름으로 조정하고 기록한다. Supabase 관리 `auth`·`storage`는 Prisma 관리 대상에서 제외한다. 모든 시각은 timestamptz로 저장하고 외부에는 ISO 문자열로 매핑한다.

| 모델            | 주요 필드와 관계                                                                                                                          |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Member          | 문자열 id PK, 정규화한 username UNIQUE, displayName, passwordHash, salt, passwordAlgorithm, passwordParameters, 생성 시각                 |
| MemberSession   | tokenDigest PK, memberId FK, expiresAt, 생성 시각. 원문 토큰 저장 금지                                                                    |
| AdminIdentity   | id PK, username UNIQUE. 자격 증명은 기존 서버 환경 설정 유지. 권한 등급 추가 없음                                                         |
| AdminSession    | tokenDigest PK, adminId FK, expiresAt, 생성 시각                                                                                          |
| Post            | 문자열 id PK, title, content, createdAt, authorId nullable FK, authorName nullable snapshot, visibility, revision 기본 0                  |
| ModerationEvent | 문자열 id PK, postId nullable FK, targetPostId snapshot, actorId nullable FK, actor snapshot, visibility, reason, createdAt, postRevision |

Post ID는 기존 문자열을 그대로 보존한다. Member FK가 없는 기존 authorId는 이관 dry-run에서 보고하고 자동으로 가짜 회원을 만들지 않는다. 해당 연결이 있는 원본 회원 파일이 확인되기 전 실제 이관을 차단한다. 작성자 미지정 글은 nullable 그대로 유지한다.

제안하는 이력 보존 정책: 글 삭제 시 ModerationEvent.postId는 SET NULL, targetPostId와 actor snapshot 및 조치 내용은 유지한다. 공개 응답은 이력을 노출하지 않는다. 장기 보관 기간·개인정보 삭제 절차는 미정이며 무기한 보관을 제품 정책으로 확정하지 않는다. v9에서는 자동 이력 삭제 job을 추가하지 않는다. 회원 탈퇴 기능 자체는 이번 범위가 아니다.

기본 인덱스는 Post(visibility, createdAt, id), Post(authorId), Event(postId, postRevision), Session(memberId/adminId), Session(expiresAt)다. revision>=0, 상태 enum, 문자열 길이 및 UNIQUE/FK를 migration에 반영한다. 제목 부분 검색은 파라미터화된 쿼리로 구현하며 작은 데이터부터 시작하고 실측 없이 trigram 확장이나 추가 인덱스를 일괄 도입하지 않는다.

## 5. 조회와 응답 계약

FO 목록/상세는 항상 public만 조회한다. 공개 DTO는 현재 Post schema가 허용하는 필드만 반환한다. 숨김 글 상세·작성자 수정/삭제는 현재처럼 404, 익명 쓰기는 401, 다른 작성자는 403, 운영 revision 충돌은 409다.

FO 제목 검색은 trim·대소문자 무시의 부분 검색이다. SQL LIKE의 `%`, `_`가 사용자 검색어에 있으면 와일드카드가 아닌 문자로 처리해 기존 includes 의미를 유지한다. BO는 현재 검색어 parser의 정규화를 유지하고 작성자 assigned/unassigned는 authorName.trim 여부를 기준으로 한다. nullable authorId만으로 판정하지 않는다.

조건 필터 → 정렬 → 페이지 분리 순서를 SQL에서 처리한다. 페이지 크기 5, 음수/잘못된 페이지 보정, 빈 결과 page=1/totalPages=0을 유지한다. 목록과 count는 동일 읽기 snapshot을 사용한다. createdAt/id로 동률 정렬을 안정화한다.

한국어 정렬은 현재 `localeCompare('ko')`와 비교한다. DB ICU 한국어 collation의 지원 여부와 실제 fixture 결과를 확인한다. 완전 일치가 불가능한 경우 코드에서 몰래 정렬 방식을 바꾸지 않고 동률/한영 혼합 fixture와 결과 차이를 사용자에게 제시한 뒤 확정한다. 전체 목록을 메모리에 가져오는 방식을 DB 전환 완료로 처리하지 않는다.

## 6. 쓰기·인증·동시성

글 수정/삭제의 실제 DB 변경 조건에도 로그인한 memberId, public 상태를 포함해 사전 권한 조회와 변경 사이의 경쟁을 막는다. 기존 route 접근 검사는 유지하며 저장소에는 신뢰할 수 있는 memberId를 전달한다. 삭제와 숨김은 같은 행 잠금 아래 재검사하거나 조건부 갱신한다. 승인되지 않은 수정·삭제로 hidden 글이 바뀌지 않는지 두 연결로 검증한다.

숨김/복구는 짧은 DB 트랜잭션에서 id + 예상 revision + 현재 상태로 조건부 UPDATE하고 revision을 증가시킨다. 갱신 0행이면 삭제/부재는 404, revision 또는 동일 상태 충돌은 409로 분류한다. 성공한 같은 트랜잭션 안에 이력을 추가한다. 이력 저장 실패 시 상태·revision도 rollback한다. 외부 HTTP 호출이나 비밀번호 해시는 트랜잭션 안에서 수행하지 않는다.

기존 FO 7일·BO 8시간, HTTP-only·SameSite=Lax·현재 secure 판단과 출처 검사를 유지한다. 토큰은 기존과 동일하게 난수 생성, DB에는 SHA-256 digest 저장, 로그인 시 이전 세션 폐기, 로그아웃 시 삭제한다. 만료 세션은 요청에서 거부하며 만료 정리 CLI를 제공한다. 파일 세션에 있던 Member snapshot 대신 관계 조회로 회원을 검증한다.

회원은 기존 scrypt(N=2^15,r=8,p=3,keylen=64,maxmem=64MiB)와 salt를 보존한다. username.toLowerCase의 기존 중복 기준을 유지하고 DB UNIQUE로 동시 가입을 보호한다. 관리자 비밀번호는 현재 환경 설정에 유지하며 AdminIdentity는 세션·처리자 참조용이다. 비밀번호 원문을 DB에 넣지 않는다.

기존 유효 세션은 digest 파일명·expiresAt·memberId/admin username을 검증해 이관 후보로 만든다. 만료/구버전 행위자 없는 관리자 세션은 이관하지 않고 재로그인을 요구한다. 잘못된 세션 파일은 개별 오류로 보고하고 계정/게시글 전체 이관을 부분 성공으로 처리하지 않는다.

## 7. 연결·권한·migration

DATABASE_URL은 앱 실행, DIRECT_URL은 CLI migration에 사용한다. direct 연결이 네트워크상 불가능하면 세션 풀러를 검토한다. 실행용 풀러/pg pool 크기는 실제 환경에서 정하고 HMR 때 무제한 연결이 생기지 않도록 한다. 인증서 검증을 끄는 방식은 사용하지 않는다.

앱용 역할은 board DML/sequence 사용에 한정하고 DDL·CREATEDB·BYPASSRLS를 부여하지 않는다. migration 역할은 board DDL 권한을 별도로 가진다. 비노출 스키마의 RLS와 전용 runtime 역할 정책을 검토하되 현재 자체 회원 쿠키가 Supabase auth.uid()로 자동 연결된다고 가정하지 않는다. 사용자별 인가는 Next.js 서버에서 수행한다. anon/authenticated에는 board 접근 권한을 부여하지 않는다. 기존 프로젝트 전체 Data API 설정은 변경하지 않는다.

schema는 Prisma migration을 유일한 앱 적용 이력으로 관리한다. 로컬 전용 PostgreSQL에서 migration 생성·검증 후 대상에 migrate deploy한다. 공유 Supabase DB에서 migrate dev/reset, shadow database 자동 생성은 하지 않는다. 로컬 PostgreSQL 사용은 이번 검증 기반이며 후속 NestJS 연결 단계를 완료한 것으로 보지 않는다. 로컬 DB 도구가 없으면 별도 테스트 DB를 지정받고 그 전에는 SQL 통합 검증 완료를 주장하지 않는다.

MCP는 프로젝트·schema 조사와 연결 상태 확인에 사용한다. MCP SQL이 된다는 사실만으로 로컬 Prisma 연결을 증명하지 않는다. 로컬 연결 비밀은 기존 환경 파일의 키 존재 여부만 확인하며 값을 출력하지 않는다. 없으면 사용자가 로컬 비밀 파일에 설정하도록 안내하고 채팅으로 비밀번호를 요구하지 않는다.

## 8. 이관·복구와 전환

사용자 원본은 수정하지 않는다. 보안 권한을 제한한 별도 백업을 만들고 dry-run에서 건수·충돌·미연결 작성자·파싱 실패를 보고한다. id/시간/상태/revision/history 기본값은 현재 Zod 계약으로 정규화한다. 원문 비밀번호·hash·salt·쿠키·세션 digest는 보고서나 로그에 출력하지 않는다.

실제 이관은 지정된 원본과 명시적 대상 프로젝트·board 스키마에 대해 실행한다. 멱등성은 migration ledger/import batch와 원본 fingerprint로 관리한다. 같은 자료의 재실행은 중복 삽입하지 않으며 다른 내용의 같은 ID는 덮어쓰지 않고 실패한다. Post+계정+이력 데이터는 한 batch 트랜잭션으로 검증·저장한다. 세션은 계정/신원 관계를 확인해 같은 전환 작업에서 가져온다.

테스트 중 기본 모드는 기존 json-server/file로 유지하고 DB 모드는 명시적 환경 선택으로 격리한다. 실패한 DB 요청을 json-server로 자동 fallback하지 않는다. DB 전환 전 쓰기를 잠시 중지하고 최종 백업/이관/검증한 뒤 전체 저장 모드를 함께 바꾼다. 부분 전환 중에는 사용자가 모드를 확인할 수 있게 실행 문서에 표시한다.

전환 실패 시 DB에서 신규 쓰기가 없을 때만 원본으로 되돌린다. DB 신규 쓰기가 발생했다면 먼저 중단·백업하고 차이 데이터를 이관하는 복구 절차를 따른다. 단순 환경 변수 변경으로 신규 데이터가 유실되는 rollback을 하지 않는다. 실제 데이터 삭제·덮어쓰기는 별도 확인한다.

## 9. 검증과 완료 조건

기존 node:test/Playwright를 유지하고 DB 전용 테스트는 별도 명령과 전용 board_test 스키마/자격 증명을 사용한다. 실행 시 대상 허용 목록과 프로젝트·스키마를 검사하며 일반 DB에서 truncate/reset하지 않는다. 테스트 연결과 migration 연결을 분리하고 생성한 테스트 데이터만 정리한다.

실패 테스트를 먼저 확인한 뒤 구현한다: 중복 가입, 해시 로그인 호환, 세션 만료/폐기, FO 공개 DTO, hidden 404, 다른 작성자 403, 검색 특수 문자/한국어 정렬/경계 페이지, 두 연결의 revision 충돌, 이력 실패 rollback, 숨김과 수정·삭제 경쟁, dry-run/재실행 충돌, 재시작/두 서버의 공유 세션.

v9 완료는 Prisma 실제 연결, 새 환경 migration 재현, 데이터 이관/복원, 위 DB 통합 테스트, 타입·린트·Webpack 빌드, 기존 핵심 브라우저 회귀를 실행한 뒤 판단한다. 일부 문서나 mock 통과만으로 완료 처리하지 않는다. 각 v9.1~v9.4 단계의 실제 결과와 제한은 README/notes에 기록한다.

## 10. 검토 결과와 환경 확인

Superpowers builder check를 별도 에이전트로 수행했다. 에이전트에 파일 도구가 없어 설계 내용을 메시지로 전달했고 중요한 미결정 사항이 없다는 결과를 받았다. 설계 승인, 특히 삭제 후 운영 이력 보존 제안이 남아 있다.

로컬에는 DATABASE_URL/DIRECT_URL 키가 확인되지 않았다. Docker 명령은 있지만 docker info는 소켓 권한 거부로 실패했다. psql/postgres/Supabase CLI는 없다. 이 환경의 실제 DB 통합 검증 경로는 구현 계획에서 확보하며 검증 전 통과를 주장하지 않는다.

## 11. 승인 시 확인할 제안과 현재 제한

사용자가 선택한 사항은 기존 인증 유지·기존 프로젝트 재사용이다. 구현자 제안은 board 비노출 스키마, 관리자 비밀번호 환경 설정 유지, 글 삭제 후 조치 이력 snapshot 보존, 기존 유효 세션 검증 이관, 단계 중 명시적 저장 모드 분리다. 승인 시 이 제안들을 포함한 설계를 검토한다. 기존 DB 조사 결과·연결 비밀·로컬 DB 도구 확인 결과는 이후 업데이트한다. 제품 구현은 설계 승인 후 Superpowers writing-plans와 TDD로 진행한다.
