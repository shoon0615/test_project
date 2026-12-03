# v9.9 · 여러 메뉴에서 재사용할 공통 책임

사용자는 오류 경계뿐 아니라 구조·기능 전체의 모듈화/재사용성을 검토하고 필요한 변경을 진행하도록 요청했다. side/board의 현재 v9.8 미커밋 작업 위에서 진행한다.

## 결정

1. `common/components/feedback/query-boundary.tsx`: Suspense·React ErrorBoundary·QueryErrorResetBoundary를 묶는다. children, resetKeys, loadingFallback, errorMessage, shouldRethrow, 선택적인 reset() 전용 ref만 받는다. 경로·메뉴·업무 타입·인증 UI는 모른다. 기본 오류 화면과 로딩을 제공하므로 다른 메뉴는 내용과 query key만 바꿔 사용한다. reset과 각 인스턴스의 실패가 다른 메뉴에 영향을 주지 않아야 한다.
2. `features/auth/components/admin-access-boundary.tsx`: 401/403이면 보호 콘텐츠를 숨기고 재로그인을 안내한다. 다른 오류는 상위 경계로 전달한다. 보호 레이아웃이 이 경계를 한 번 구성하고 각 메뉴는 QueryBoundary를 사용한다. URL/메뉴 전환으로 인증 경계를 reset하지 않는다. 서버 인가는 계속 각 서버 진입점에서 수행한다. 보호 Provider는 adminQueryDefaults를 한 번 주입해 일반 Query와 Mutation의 401/403도 상위 경계로 보낸다. 409/503은 폼 내부 오류로 남긴다. common은 이 정책을 인자로 받을 뿐 관리자 경로를 모른다.
3. `common/lib/http-client.ts`의 `isAccessError`, `common/lib/query-client.ts`의 `throwQueryError`: HTTP 인증 오류 판정과 캐시 있는 Query 오류 전달 정책을 공유한다. 범용 QueryBoundary는 기본적으로 HTTP 401/403을 상위로 보내고 shouldRethrow로 다른 정책을 주입받을 수 있다.
4. `config/navigation.ts`에 실제 메뉴 항목을 두고 AdminShell은 목록을 렌더링한다. 공통 `common/lib/navigation.ts`가 가장 구체적인 경로를 선택해 상세 화면과 하위 메뉴의 활성 상태를 판정한다. 아직 없는 실제 메뉴·페이지는 만들지 않는다. 두 메뉴·중첩 메뉴는 테스트 fixture로 검증한다.
5. `common/server/read-json-input.ts`에 `readValidatedJson`을 추가한다. 바이트 제한·JSON 해석·schema 검사 결과를 일관된 ok/data 또는 status/error로 반환한다. 게시글·운영 API가 사용하고, 입력 schema·크기·메시지·권한·저장 규칙은 기능에 남긴다.
6. `common/server/request-origin.ts`의 `isSecureRequest`를 일반/관리자 세션 API에서 공유한다. 기존 forwarded proto 판단을 그대로 보존하고 새로운 신뢰 정책은 추가하지 않는다.

## 유지할 책임

- FO와 BO의 UI 시스템/페이지네이션 표현, 상세·운영 입력 schema와 권한은 서로 다르므로 억지로 통합하지 않는다.
- 공통 Form/Field/Table/HTTP/schema/QueryClient/DB factory는 이미 재사용 가능하다. 다시 감싼 CRUD factory나 임의 메뉴 레지스트리·전역 상태를 추가하지 않는다.
- 삭제·로그아웃의 로컬 요청 상태는 Query 상태와 중복되는 것이 아니므로 이 작업을 이유로 전역 QueryProvider나 범용 action framework를 도입하지 않는다.
- 파일 수보다 책임과 호출부의 이해 가능성을 우선한다. 새로운 공통 파일은 구체적인 사용처 또는 복수 소비자 테스트로 근거를 둔다.

## 검증

- 신규 공통 API가 없는 상태의 Red를 확인한 뒤 구현. 서로 다른 QueryBoundary 두 개의 오류·로딩·재시도 격리와 상위 오류 전달을 검증한다.
- 보호 경계가 메뉴 자식 변경 뒤에도 캐시를 숨기는지 검사. 기존 같은 조건 검색·반복 실패·인증·뒤로 가기 검사는 유지한다.
- 내비게이션 root/상세/하위 메뉴/경로 접두사 혼동과 순서 독립성, JSON 크기·잘못된 JSON·schema 변환·에러 구분, 보안 쿠키 판정을 검사한다.
- 타입·lint·빠른 검사·빌드/HTTP·Playwright, 보안 쿠키/입력 경로가 실제 서버와 일치하는지 격리 DB 회귀, 독립 리뷰.
- README·notes·temp 가이드에 v9.9와 새 메뉴 연결 예시·공통/업무 책임을 기록한다. 사용자 DB·비밀·인증 파일·외부 bkit 사본은 건드리지 않고 commit/push하지 않는다.

구현 판단: 경계 라이브러리의 전체 인스턴스를 노출하는 대신 reset()만 공개한다. 메뉴가 내부 state나 라이브러리 타입에 결합되는 것을 막는 작은 공통 API다.

독립 리뷰 보완: 기존 운영 Mutation의 인증 오류는 FormServerError에만 남았다. 이를 먼저 실패로 확인한 뒤 개별 hook이 아닌 보호 Provider의 기본 정책으로 수정했다. 실제 브라우저 저장 중 세션 만료도 회귀에 추가한다.
