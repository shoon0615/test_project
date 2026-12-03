# v9.9 · 재사용 구조 설계 대조

2026-12-03. bkit plan/design/pre-write/post-write/analyze 안내와 Superpowers 설계·TDD·검증·독립 리뷰를 적용했다. bkit 분석 안내는 자동 품질 점수나 커버리지 측정이 아니다.

| 검토한 책임    | 적용 또는 유지 이유                                                                                                                     |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 조회 경계      | QueryBoundary로 Suspense·React/Query 오류 복구·기본 UI를 재사용. 오류 판정 주입과 reset()만 공개                                        |
| 보호 메뉴 인증 | AdminAccessBoundary와 adminQueryDefaults를 보호 레이아웃/Provider에 한 번 구성. 일반 Query·Mutation401/403 전달, 409/503은 폼 내부 처리 |
| 메뉴 구성      | config/navigation과 activeNavigation을 분리해 실제 항목으로 셸/제목 구성. 두 메뉴·중첩·접두사 혼동은 fixture 검사                       |
| API 입력       | readValidatedJson을 게시글·운영 API에서 공유. 문법/크기/schema 상태와 변환 보존                                                         |
| 세션 요청      | 일반/관리자 API가 isSecureRequest 공유. 기존 forwarded proto 의미 보존                                                                  |
| 폼·표·HTTP     | 기존 Form/Field/DataTable/requestJson/jsonBody 사용. 같은 책임을 다시 감싼 wrapper는 만들지 않음                                        |
| 업무·저장소    | 메뉴별 schema·인가·공개 DTO·트랜잭션·revision·잠금은 각 기능/도메인에 유지                                                              |
| 로컬 action    | 삭제·로그아웃의 요청 상태는 Query 중복이 아니므로 전역 provider/action framework로 변경하지 않음                                        |

## 실패와 보완

- 새 모듈 경로 미존재 및 서버 공통 함수 미구현 실패 확인 후 구현했다. 초기 기존 20개는 통과했다.
- 독립 리뷰가 운영 Mutation 인증 오류가 폼에만 남는 기존 문제를 확인했다. Provider 정책 미적용 상태에서 401/403 테스트가 실패한 뒤 공통 기본 정책으로 수정했다.
- 테스트 도우미가 setDefaultOptions로 Mutation 정책을 지우는 문제도 재검토에서 찾아 기본 옵션을 보존했다. 관련11개 재검증 통과.
- 테스트 코드의 throw-only 반환 타입과 import 정리 구문 오류를 타입/lint에서 발견해 수정했다. 제품 동작 문제의 Red와 설정 실수를 구분한다.

## 검증 결과

- 최종 npm run test:all: 타입·lint·Vitest45(단위24/컴포넌트21)·프로덕션 빌드·HTTP3·Playwright25 통과.
- 신규 실제 브라우저 검사: 세션을 지운 뒤 운영 저장하면 상세 본문/폼이 사라지고 관리자 로그인 안내가 표시됨.
- bash scripts/test-database.sh: 임시 Docker PostgreSQL/연결12 통과, 스크립트 소유 컨테이너 정리.
- 두 QueryBoundary의 독립 로딩·재시도, 인증 뒤 자식 변경, 일반 오류 상위 전달, schema 변환·413/400, 메뉴 경로·순서 독립성 검사.
- 독립 재검토에서 제품 코드의 남은 조치 항목 없음. 문서 로컬 링크 점검과 변경 파일 형식/공백 검사를 수행.

## 범위

side/board의 v9.8 미커밋 작업을 바탕으로 진행했다. 다른 실습 프로젝트·생성 Prisma·외부 bkit 사본·환경변수·사용자 db.json·인증 원본·CA·백업·Supabase DB는 변경하지 않았다. 신규 실제 메뉴나 회원 관리 API는 만들지 않았다. Jest/CI/커버리지 측정·commit/push는 포함하지 않았고 Spring Boot→NestJS와 배포 후속 계획은 유지한다.
