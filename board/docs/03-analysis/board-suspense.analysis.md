# v9.8 · 설계 대조와 검증

2026-12-03. bkit plan/design/pre-write/post-write/analyze 핸들러를 사용하고 설계와 실제 구현을 직접 대조했다. bkit의 분석 안내는 자동 코드 검증이나 커버리지 측정이 아니다.

| 요구                | 결과와 근거                                                                              |
| ------------------- | ---------------------------------------------------------------------------------------- |
| Suspense·오류 복구  | admin-list.tsx의 useSuspenseQuery·Suspense·QueryErrorResetBoundary·ErrorBoundary         |
| 중복 요청 상태 제거 | retrying/수동 async retry와 운영 폼 saved 제거. Query·Mutation 상태 사용                 |
| 일반 오류 복구      | 오류→로딩→복구, 반복 실패, 같은 조건 검색, 실패 조건 재방문 검사                         |
| 인증 후 캐시 숨김   | 바깥 인증 경계는 URL로 reset하지 않음. 401/403, 브라우저 뒤로 가기에서 검색·표 없음 확인 |
| 이전 요청 격리      | Suspense 취소 미지원 제약 명시. 다른 조건의 늦은 응답이 현재 목록을 덮어쓰지 않음        |
| 파일·중복 정리      | src 108개→100개(생성 Prisma 제외). 기능별 API, MUI 필드, 표 wrapper·조회 hook 정리       |
| 공유 규칙           | JSON 요청 옵션, 페이지 크기, KST formatter, 암호 파라미터를 공통화                       |
| 유지한 책임         | API schema, 원본·DB 모드 선택, 서버 인가/origin, revision/트랜잭션·잠금 유지             |
| 설명·학습           | README·notes·temp/testing-guide·next-chat-guide 경로/설명 갱신                           |

## 실제 검증

- 최종 `npm run test:all`: 테스트 타입·lint·Vitest 20개(단위8/컴포넌트12)·빌드·HTTP3·Playwright24 통과.
- `bash scripts/test-database.sh`: DB 관련 리팩토링 후 격리 PostgreSQL/연결12 통과. 사용자 Supabase에는 연결·변경하지 않음.
- 독립 리뷰에서 같은 조건 검색 복구 누락과 인증 뒤 다른 캐시 조건 노출 가능성을 발견. 각각 Red 확인 후 수정하고 재검토에서 추가 조치 항목 없음.
- 경로 참조 검색·TypeScript 모듈 참조 조사: 삭제 파일을 참조하는 소스/테스트 없음. import-data는 scripts에서 사용하는 서버 도구이므로 유지.

## 범위와 제약

검토 범위는 side/board의 src·설정·테스트다. 생성 Prisma·외부 bkit 사본·다른 실습 프로젝트는 정리 대상이 아니다. 작은 파일도 재사용·보안 책임이 있으면 유지했다. 전체 기능의 전면 TDD·100% 커버리지·모든 잠재 결함 제거를 주장하지 않는다.

기존 npm audit은 concurrently/shell-quote critical2를 보고한다. 이번 조회 전환과 무관한 강제 major 업데이트는 적용하지 않았다. 사용자 db.json·환경변수·인증 원본·CA·백업은 변경하지 않았다. commit/push는 하지 않았고 Spring Boot→NestJS 연결과 기존 배포/테스트 후속 계획은 유지한다.
