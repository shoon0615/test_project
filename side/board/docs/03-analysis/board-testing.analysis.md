# board-testing · v9.7 설계 대조

2026-12-03. bkit analyze는 설계 경로와 분석 안내를 제공했고, 아래 대조는 실제 코드·명령 결과를 직접 확인한 기록이다. 자동 품질 점수나 커버리지 수치로 해석하지 않는다.

| 설계 항목                          | 구현·근거                                                                    |
| ---------------------------------- | ---------------------------------------------------------------------------- |
| Jest 제외, 빠른 테스트 추가        | package.json, Vitest 5·RTL·MSW 3                                             |
| Node/jsdom 및 Playwright 수집 분리 | vitest.config.ts, playwright.config.ts                                       |
| 실제 parser·HTTP·컴포넌트 검증     | tests/unit 7개, tests/component 6개                                          |
| 요청/상태 격리                     | tests/support의 MSW·DOM·QueryClient·fetch 정리                               |
| 진행 상태 TDD                      | 지연 응답 중 버튼·status 검사 Red 후 admin-list.tsx 수정                     |
| 타입·기존 계층 유지                | 테스트 타입, lint, 빌드, HTTP 3개, 격리 DB 12개 통과. Playwright 24개도 통과 |
| 설명·후속 계획                     | README, notes, temp/testing-guide.md. Spring Boot·NestJS 유지                |

독립 코드 리뷰에서 조치가 필요한 결함은 발견되지 않았다. 검색 조건 변경 중 취소 경계는 AbortSignal 사용을 확인했으나 별도 신규 회귀 테스트까지 추가하지 않았다. async RSC·실제 SQL은 MSW 컴포넌트 검사의 검증 범위가 아니다. 전체 커버리지 측정·CI·Jest 도입은 이번 범위에 없다.

npm audit은 concurrently·shell-quote의 critical 2건을 보고한다. 이번 범위에서 강제 major 업데이트를 하지 않았으며 별도 의존성 정비가 필요하다.
