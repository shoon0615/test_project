# v9.9.1 · 샘플 설계

`sample-posts/components/sample-post-list.tsx` → `sample-posts/api/posts.ts` → 기존 `GET /api/posts` 순서로 읽습니다. API 응답은 기존 `postSchema` 배열로 검사합니다. 화면은 제목 목록과 빈 결과만 표시하며 로딩·오류·재시도는 기존 QueryBoundary에 맡깁니다. QueryProvider는 실제 관리자 구조처럼 상위에서 공급합니다.

문서만으로 설명하는 방법은 실행을 확인하기 어렵고 별도 샘플 페이지는 라우트·진입점이 추가됩니다. 이번에는 실행 가능한 샘플 파일 2개와 테스트 2개를 선택합니다. 이는 요청 범위 안에서 정한 구현 선택입니다.

단위 테스트는 기존 입력 schema의 앞뒤 공백 정리·빈 제목 거절을 보여 줍니다. 화면 테스트는 실제 컴포넌트·API 함수·공통 모듈을 사용하고 MSW가 HTTP 응답만 제공합니다. 세 경우는 제목 표시, 빈 목록 안내, 503 후 사용자의 재시도로 복구입니다. 각 테스트 캐시는 분리하고 기존 support 정리 절차를 사용합니다.

샘플은 새 URL이나 메뉴를 등록하지 않습니다. 테스트는 DB·환경 변수 없이 실행하며 서버 API·Prisma·권한 검사를 검증하는 테스트와 구분합니다. 짧은 안내는 `docs/temp/sample-guide.md`, 실행은 `npm run test:sample`입니다. v10 이후 학습 로드맵은 유지합니다.
