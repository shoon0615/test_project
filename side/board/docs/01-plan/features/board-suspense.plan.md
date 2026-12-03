# v9.8 · Suspense와 코드 정리 실행 계획

**목표:** 목록 조회 상태는 라이브러리에 맡기고, 중복 구현과 한 번만 쓰는 전달 파일을 줄인다.
**설계:** [board-suspense.design.md](../../02-design/features/board-suspense.design.md). 사용자가 설계와 실행을 함께 요청했다. 기존 feature 브랜치의 미커밋 v9.7 작업 위에서 진행하며 자체 실행한다.

- [x] tests/component/admin-list.test.tsx: 실패→로딩→복구, 실패 뒤 조건 변경, 반복 실패, 캐시 갱신·401/403 검사. 기존 구현에서 새 요구의 Red 확인.
- [x] admin-list.tsx: useSuspenseQuery·ErrorBoundary·QueryErrorResetBoundary 구성. hook과 표 wrapper 제거. 검색 폼 유지, 조건별 reset, auth 오류 노출 차단.
- [x] tests/unit: JSON 쓰기와 API 계약 검증. HTTP jsonBody, 기능별 API 파일 통합, formatter·페이지 크기 중복 제거. 기존 동작 회귀 기준 유지.
- [x] 프로젝트 src·설정·테스트를 검토하고 변경/유지 이유 기록. React 경계·접근성·불필요한 상태를 재검토.
- [x] 타입·lint·빠른 테스트·빌드·HTTP·Playwright·격리 DB 검사와 독립 리뷰. README·notes·학습 가이드 갱신.

중요한 경계: 첫 실패/캐시 있는 실패, 인증 실패 중 재조회, 검색 중 이전 요청, 조건 변경 후 오류 경계 초기화, SSR hydrate 후 불필요한 재조회. 각 경우는 컴포넌트 또는 기존 브라우저/DB 검사에서 확인한다. 보안 경계나 DB 모델·마이그레이션은 이번 가독성 정리로 바꾸지 않는다.
