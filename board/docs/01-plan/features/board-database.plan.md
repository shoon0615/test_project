# board-database · v9 실제 DB 전환 계획

작성일: 2026-12-02. 상태: 사용자 승인 후 구현·실제 Supabase 연결·이관·복원 검증 완료. 최신 보완은 v9.6이며 상세 결과는 README와 검증 보고서를 확인합니다.

## 목적

현재 json-server의 게시글과 로컬 파일의 회원·세션을 실제 PostgreSQL 저장으로 전환한다. 기존 FO·BO의 사용 흐름과 응답 계약을 기준으로 데이터 저장 기술의 차이를 학습한다. Prisma는 TypeScript에서 DB를 다루는 도구, PostgreSQL은 데이터를 저장하는 DB, Supabase는 PostgreSQL을 제공하는 서비스다.

## 사용자 요구와 참고 자료

- 우선 Prisma + Supabase PostgreSQL, 이후 Java/Spring Boot + PostgreSQL API, 이어 Docker PostgreSQL + NestJS API를 연결한다. 첫 단계 성공 이후에도 후속 두 단계를 유지한다.
- 버전별 학습 설명은 README와 notes에 기록한다. 이 파일은 별도 버전 설명서가 아니라 bkit 기능 계획이다.
- [Bulletproof React src](https://github.com/alan2207/bulletproof-react/tree/master/apps/nextjs-app/src): 실제 `features/discussions/api/get-discussions.ts`, `lib/api-client.ts`, `config/env.ts`를 확인했다. 기능별 API·Query 옵션, 공통 요청 도구, Zod 환경 검증의 책임 분리를 참고한다. 원본 cookies 동기 호출이나 클라이언트 알림 결합을 그대로 복사하지 않는다.
- [HEROPY Prisma·Supabase 글](https://www.heropy.dev/p/bCffI2): 용어 → 연결 흐름 → 설정 파일 → 실습 순서와 Prisma 7 드라이버 어댑터·CLI 연결 구분을 참고한다. 요금·버전·설정은 구현 시 공식 문서와 실제 패키지에서 검증한다.
- [Prisma 7 Client 공식 문서](https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/introduction), [Supabase Prisma 공식 문서](https://supabase.com/docs/guides/database/prisma), [Supabase 변경 이력](https://supabase.com/changelog.md)을 확인했다. 버전 없는 Prisma 문서가 다른 메이저로 연결될 수 있어 버전별 문서를 사용한다.

## 접근 방식 · 사용자 선택 완료

1. **권장안**: Next.js 서버 인증·API를 유지하고 Prisma로 저장소를 교체한다. 변경 범위가 작고 후속 Java/NestJS API와 같은 계약을 비교하기 쉽다.
2. **대안**: Supabase Auth·Data API도 함께 도입한다. Supabase 기능을 넓게 학습하지만 기존 로그인 ID·세션·권한과 후속 백엔드의 인증 계약까지 변경된다.

사용자는 Prisma·PostgreSQL·Supabase 조합을 지정했으며, 인증 교체까지 지정한 것은 아니다. 사용자는 1번 권장안을 선택했다.

## 범위와 구조

- `app`: 라우팅·인증·응답 조합. `features`: 작업별 API·UI·조회. `domain`: 정책·저장소. `common`: 업무 독립 DB 연결 도구. `config`: 서버 환경 검증이라는 현행 경계를 유지한다.
- 게시글·회원·세션·관리자 신원·운영 이력을 설계한다. 기존 관리자 자격 증명을 DB 계정으로 전환할지 환경 설정으로 유지할지 구분한다.
- 서버에서만 Prisma를 사용한다. DB 비밀은 `NEXT_PUBLIC_` 변수가 될 수 없다.
- 필터·정렬·페이지 조회와 총계는 DB로 이동한다. 현재 BO `localeCompare('ko')`와 PostgreSQL collation의 순서 차이는 데이터 예제로 명시하고 검증한다.
- 상태·revision 조건부 갱신과 이력 추가를 하나의 트랜잭션으로 처리한다. 기존 프로세스 내부 Map을 분산 동시성 보장으로 취급하지 않는다.
- 일반 글의 ID가 UUID라는 가정은 하지 않는다. 기존 ID·작성자 미지정·존재하지 않는 작성자 참조에 대한 이관 규칙을 설계한다.
- 회원 로그인 ID는 현재 계정 파일명에서 복원한다. scrypt 해시·salt·파라미터를 보존하거나 명시적 재설정 방안을 제시한다. 원문 비밀번호와 해시는 출력하지 않는다.
- 이력은 별도 테이블 후보로 설계하고 게시글 삭제 이후 보존 정책을 확정한다. 회원 탈퇴 기능·관리자 권한 세분화는 이번 신규 구현 범위가 아니다.

## 환경과 마이그레이션

연결된 계정에서 서울 리전의 `shoon0615's Project` 하나를 확인했으며 최초 상태는 INACTIVE였다. 사용자는 기존 프로젝트를 확인 후 재사용하기로 선택했다. 재개 요청은 성공했고 이후 확인 상태는 COMING_UP이다. 새 프로젝트 생성·스키마 변경은 수행하지 않았다.

대상 선정 후 기존 테이블과 노출 스키마를 먼저 조회한다. 기존 앱과 분리한 스키마 및 최소 권한의 서버 DB 역할을 검토한다. 관리형 `auth`·`storage` 스키마를 Prisma가 관리하지 않도록 한다. Data API 노출 스키마에는 RLS와 권한을 검토하며 기존 프로젝트 전체 설정을 임의 변경하지 않는다.

Prisma CLI용 직접/세션 연결과 앱 실행용 풀러 연결은 네트워크·실행 환경에 맞춰 결정한다. 런타임 계정에 마이그레이션 권한을 부여하지 않는 구성을 검토한다. Prisma migration을 적용 이력의 기준으로 사용하고 Supabase migration과 중복 관리하지 않는 방안을 상세 설계한다. 실제 DB reset이나 기존 테이블 덮어쓰기는 하지 않는다.

사용자 `db.json`·회원 파일을 보존한다. 이관은 기본 dry-run, 별도 대상, 중복/작성자 누락/건수 검증 후 명시적으로 실행한다. 백업 복원과 재실행 처리도 검증한다.

## 작업 단위와 성공 기준

| 단계                  | 배우는 내용                              | 완료 증거                                          |
| --------------------- | ---------------------------------------- | -------------------------------------------------- |
| v9.1 설계·연결 기반   | DB·ORM·호스팅의 역할, 스키마와 migration | 승인된 설계, 환경 검증, 실제 DB 연결 확인          |
| v9.2 게시글·운영 저장 | SQL 검색·페이지 조회, FK·인덱스·트랜잭션 | CRUD·공개 경계·409 충돌·실패 원자성 테스트         |
| v9.3 회원·세션 영속화 | 해시·세션 만료·폐기와 여러 인스턴스      | 로그인·소유권·재시작·로그아웃 회귀                 |
| v9.4 이관·전체 회귀   | 데이터 보존·복원과 실행 재현             | dry-run/이관/복구 검증, 실제 DB 통합·브라우저 회귀 |

세부 번호는 작업 분할 제안이다. v9.1 문서만으로 DB 전환을 완료 처리하지 않는다. 실패 테스트 → 최소 구현 → 리팩토링을 적용하고 기존 Node/Playwright 테스트를 유지한다. 실제 DB 테스트는 모킹과 분리하고 전용 데이터와 계정만 사용한다. 타입·린트·빌드·핵심 브라우저 회귀를 최종 확인한다.

## 실제 수행과 남은 절차

- 수행: 참고 자료와 현행 코드 확인, Supabase 프로젝트 목록 조회, 설치된 Next 환경 변수 문서 확인, Superpowers brainstorming 및 Supabase 스킬 확인, bkit 로컬 init/get-status/pdca-plan 핸들러 실행.
- bkit이 MCP 도구로 노출되지 않아 설치된 로컬 핸들러를 사용했다. 자동 감지는 Starter였으나 서버 DB 통합 계획은 Dynamic 템플릿으로 등록했다.
- 미수행: 설계 승인, 구현 계획 확정, 실패 테스트 작성, 패키지 설치, 실제 DB 연결·이관, 전체 테스트·배포·커밋/push.
- 다음: 선택한 접근 방식과 대상 프로젝트를 반영한 [상세 설계](../../02-design/features/board-database.design.md)를 제시하고 승인 후 Superpowers writing-plans 및 TDD 절차로 진행한다.

## 실행 후 상태

설계 승인 후 Prisma7.10.1과 로컬 DB 저장·인증·이관 도구를 구현했다. 기본 npm test, Playwright20, 격리 PostgreSQL9 및 타입·린트가 통과했다. [진행 분석](../../03-analysis/board-database.analysis.md)에 확인한 결과와 원격 연결·이관/복원 미수행을 기록했다. 전체 완료가 아니다.
