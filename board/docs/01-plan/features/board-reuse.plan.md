# v9.9 · 재사용 구조 실행 계획

**목표:** 여러 메뉴가 공유할 조회·인증·메뉴 판정·서버 입력 책임을 분리한다.
**설계:** [board-reuse.design.md](../../02-design/features/board-reuse.design.md). 사용자 승인 범위에 따라 직접 설계·실행한다.

- [x] tests/component/query-boundary.test.tsx, admin-access-boundary.test.tsx: 두 독립 메뉴의 오류/재시도·상위 전달·인증 후 자식 변경의 Red 확인. 공통 QueryBoundary와 보호 레이아웃 경계 구현.
- [x] admin-list.tsx와 render-admin.tsx를 새 조합으로 전환. 같은 URL 검색 ref reset·캐시 오류·401/403·폼 유지 회귀 확인.
- [x] tests/unit/navigation.test.ts: 상세·복수 메뉴·접두사 혼동·root/미일치 검사 Red. 공통 경로 판정과 config/navigation, AdminShell 적용.
- [x] tests/unit/server-input.test.ts: 크기/문법/schema·변환·HTTPS 판단 Red. readValidatedJson과 isSecureRequest 구현 후 게시글·운영·일반/관리자 세션 API에서 재사용.
- [x] 독립 리뷰·전체 검증·README/notes/학습 예시·설계 대조 기록. 기존 Spring Boot→NestJS 로드맵 유지.

실패 위험: 다른 경계까지 reset되는 경우, 인증 오류가 일반 재시도로 풀리는 경우, 같은 조건 검색이 복구되지 않는 경우, 하위 메뉴 활성 오판, JSON 오류 상태나 쿠키 secure 정책이 바뀌는 경우. 각 항목을 신규 공통 테스트와 기존 API/브라우저 회귀로 확인한다.
