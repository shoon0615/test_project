# board-database 설계 대조와 실제 검증

기록일: 2026-12-02. 로컬 구현 후 실제 Supabase 연결·이관까지 검증했다. 이 기록은 배포 완료나 후속 Spring Boot/NestJS 완료를 뜻하지 않는다.

| 설계 항목              | 확인한 증거                                                                                                 |
| ---------------------- | ----------------------------------------------------------------------------------------------------------- |
| 전용 PostgreSQL 스키마 | Prisma initial migration 실제 적용, 업무 테이블·migration 이력 모두 board                                   |
| 원격 TLS               | Supabase 제공 CA·verify-full, Node TLS stream encrypted/authorized 모두 true                                |
| 역할 분리              | 앱 계정 DML 허용, schema CREATE·CREATEROLE·BYPASSRLS 불가, migration 이력 SELECT 불가                       |
| 공개 API 접근 차단     | anon/authenticated의 board USAGE 불가, public migration 이력 없음                                           |
| 게시글 저장            | 검색·정렬·페이징·작성자 조건·공개 DTO·revision 경쟁·운영 이력 원자성 구현 및 격리 DB 검증                   |
| 기존 인증 유지         | scrypt 해시·opaque 세션 유지, 실제 두 Next 서버에서 Supabase 세션 공유 검증                                 |
| 실제 원본 이관         | 게시글15·회원2·운영 이력3·유효 회원/관리자 세션 각1, ID·작성자·시각·해시·필드 대조                          |
| 원본 보존              | 적용 전후 source fingerprint 동일, db.json·인증 파일 덮어쓰기 없음                                          |
| 재실행 안전성          | 동일 원본 imported:false, 변경 원본 ID 충돌 rollback은 격리 fixture 검증                                    |
| 백업 복원              | 실제 .board-backups 원본을 새 임시 PostgreSQL에 복원, fingerprint·건수·회원 해시 확인                       |
| 실제 전체 연결         | Chromium→Next API→Prisma→Supabase 가입·글 조회/작성/삭제·두 서버 세션 공유 성공, fixture 정리 후 15글/2회원 |

## 발견한 문제와 조치

1. CLI가 `.env.local`을 읽지 않았다. 프로세스 환경 변수 우선, `.env.local`, `.env` 순으로 명시했다. 실제 CLI 회귀 테스트로 잘못된 주소 거부·비밀 비노출과 유효 설정 dry-run을 대조한다.
2. 연결 URL의 비밀번호 특수문자는 원본 비밀 백업 후 URL 인코딩했다. verify-full과 사용자 제공 CA 경로를 지정했다. TLS 검증을 끄지 않았다.
3. 최초 migration 이력이 public에 생성돼 보안 검사에 노출됐다. 이번에 생성한 이력만 board로 이동하고 공개 역할 권한을 회수했다. CLI가 schema=board를 강제하며 재실행 시 pending migration 없음 확인했다. 기존 public 사용자 데이터는 변경하지 않았다.
4. 별도 구현 리뷰에서 발견한 TLS 누락·세션 fingerprint 누락·JS/SQL trim 차이는 이전 Red→Green으로 수정했다. 최종 연결 리뷰는 Critical/Important 없음. Minor인 부모 환경 변수 의존성을 격리하고 유효 설정 대조를 추가했다.

## 보안 검사 해석

이력 테이블의 RLS 무정책 INFO는 의도한 기본 거부다. 앱/공개 API 역할이 이력을 읽을 필요가 없다. Supabase Auth의 유출 비밀번호 보호 비활성 경고는 남아 있다. 이번 구현은 Supabase Auth를 사용하지 않고 기존 인증을 유지하며, 이 설정을 변경하지 않았다. 자체 인증의 운영 계정 복구·비밀번호 보호 정책은 후속 운영 설계 항목이다.

[Supabase 이력 테이블 RLS 안내](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy) · [Supabase Auth 비밀번호 보호](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)

## 검증 실행 기록

- 최신 기본 Turbopack build 성공. typecheck·lint 성공.
- 실제 Supabase 연결·migration·재실행·권한·이관·백업 복원·브라우저 전체 연결 성공.
- 이전 실행에서 JSON 브라우저20·HTTP3·격리 DB9가 통과했다. 이번 동시 실행에서는 HTTP 전체20초 timeout과 DB 브라우저 로그인 UI5초 대기 실패가 발생했다. DB 저장소 단위 검증8개는 통과했다. 병렬 부하 여부를 확인하기 위해 CPU 검사와 무관한 작업을 끝내고 순차 재실행한다. 최종 결과는 아래에 추가하며 실패를 통과로 간주하지 않는다.

## 범위

기존 로그인 체계와 API 계약을 유지했다. Supabase SDK/Auth 도입·공개 배포·commit/push는 수행하지 않았다. 다음 요구인 Java+Spring Boot+PostgreSQL API, 이후 Docker PostgreSQL+NestJS API를 보존한다. bkit은 실제 로컬 핸들러로 진행 상태를 기록하고 문서/실행 증거를 수동 대조한다. 자동 분석 점수를 실제 검증으로 간주하지 않는다.

### 최종 순차 검증과 전환

- 격리 PostgreSQL 회귀9/9 통과. 기존 HTTP3/3 통과. 동시 검사에서 난 시간 초과는 순차 재실행에서 재현되지 않았다. timeout 수치나 제품 코드를 바꾸지 않았다.
- 실제 이관 batch와 현재 원본 fingerprint 최종 일치를 확인한 뒤 로컬 `.env.local`의 BOARD_STORAGE를 postgres로 전환했다. 비밀·CA·백업은 Git에서 제외했다. 실행 중인 서버는 재시작해야 한다.

- 리뷰 후 최종 환경설정3/3 통과(잘못된 로컬 주소 거부 및 유효 dry-run 대조 포함). 완료 범위와 후속 항목은 [보고서](../04-report/features/board-database.report.md)에 기록했다.

## v9.5 후속 결함 · 관리자 검색과 페이지 재방문

사용자가 DB/다른 화면의 변경이 전체 검색과 페이지 재방문에 바로 나타나지 않는다고 보고했다. 두 브라우저 테스트로 동일 조건 검색 무요청과 30초 이내 페이지 캐시 재사용을 각각 Red로 재현했다. API의 no-store와 DB migration 문제가 아니라 클라이언트 캐시/URL 갱신 경로였다.

useAdminConditions의 refreshConditions는 명시적 조회 시 대상 query를 staleTime:0으로 먼저 요청하고 URL을 변경한다. 초기 hydration과 hover/focus prefetch는 유지한다. 첫 회귀에서 fetchQuery 오류가 Form과 목록에 중복 표시되는 실패를 확인해, Query 오류 상태는 유지하고 목록 오류 UI에서만 처리하도록 수정했다. 별도 리뷰는 해당 수정까지 구체적 문제 없음으로 확인했다. bkit pre/post-write는 minor_change로 분류했으며 새 기능의 PDCA 완료로 부풀리지 않았다. React 컴포넌트 점검에서는 기존 접근성·링크의 보조키·서버/클라이언트 경계 유지 여부를 확인했다.

최종 검증: 기본 Turbopack build(TypeScript 포함), lint, 변경 코드 Prettier·공백 검사, 관리자/게시판/운영/조회 테스트12 모두 통과. 사용자 DB 변경·배포·commit/push 없음.
