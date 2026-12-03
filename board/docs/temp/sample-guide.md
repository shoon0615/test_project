# 처음 온 개발자를 위한 작은 샘플

**v9.9.1 · 게시글 제목 목록 하나로 프로젝트의 요청·화면·테스트 흐름을 익힙니다.**

## 먼저 실행하기

```bash
cd board/ui
npm ci                 # 처음 받은 환경에서만 실행
npm run test:sample
```

테스트는 MSW가 API 응답을 제공하므로 DB·환경 변수·개발 서버가 필요 없습니다. 화면은 jsdom(테스트용 DOM)에서 렌더링합니다. 새 URL이나 브라우저 샘플 페이지는 등록하지 않았습니다.

## 이 순서로 읽으세요

| 순서 | 파일                                                                         | 핵심                                                          |
| ---- | ---------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 1    | [샘플 화면](../../ui/src/features/sample-posts/components/sample-post-list.tsx) | 조회한 제목 표시, 빈 결과 안내, 공통 로딩·오류·재시도         |
| 2    | [샘플 API](../../ui/src/features/sample-posts/api/posts.ts)                     | GET 요청 후 기존 게시글 schema로 응답 검사                    |
| 3    | [단위 테스트](../../ui/tests/unit/post-input.sample.test.ts)                    | 함수에 입력을 주고 결과 확인                                  |
| 4    | [화면 테스트](../../ui/tests/component/post-list.sample.test.tsx)               | 가짜 HTTP 응답 준비 → 화면 실행 → 사용자에게 보이는 결과 확인 |

```text
SamplePostList → useSuspenseQuery → fetchSamplePosts → requestJson
                                                         ↓
                                                    GET /api/posts
테스트: MSW가 HTTP 응답 제공
실제 서버: Route Handler → 게시글 저장소 → Prisma/PostgreSQL 또는 json-server
```

샘플은 실제 `postSchema`, `requestJson`, `QueryBoundary`를 사용합니다. 테스트 안의 데이터만 가짜이며 API 함수나 컴포넌트를 가짜로 바꾸지 않습니다. API 실패 뒤 공통 **다시 시도** 버튼으로 목록이 복구되는 것까지 확인합니다.

## 직접 바꿔 보기

1. 화면 테스트의 `posts`에서 제목을 바꾸고 실행합니다. 화면의 기대 제목과 달라져 실패합니다.
2. 기대 제목도 바꾸면 다시 통과합니다. 테스트가 화면 변화를 감지하는 과정을 볼 수 있습니다.
3. 단위 테스트에서 공백뿐인 제목을 정상 제목으로 바꿔 어떤 결과가 나오는지 확인합니다.

이 실습은 테스트 사용법입니다. **TDD**는 새 동작의 실패 테스트를 먼저 확인한 뒤, 그 테스트를 통과할 최소 구현을 작성하는 개발 순서입니다.

## 실제 기능을 만들 때

샘플 목록은 상위 `QueryProvider`가 필요합니다. 테스트의 `renderSample()`이 공급자를 연결하는 최소 예시이며, 실제 관리자는 이미 [AdminProvider](../../ui/src/app/admin/provider.tsx)가 이를 공급합니다. 관리자 인증 처리는 기존 보호 레이아웃을 따릅니다.

샘플의 API 주소는 기존 공개 API이며, 브라우저에서 연결하면 실제 데이터를 읽습니다. 서버 흐름은 [공개 API](../../ui/src/app/api/posts/route.ts) → [저장소](../../ui/src/domain/posts/server/repository.ts) 순서로 이어서 읽으세요. **MSW 테스트는 서버 권한·SQL·DB 제약을 검사하지 않습니다.**

복사해서 새 기능을 만들 때는 기능명·API 주소·응답 schema·queryKey를 함께 바꿉니다. 검색·수정·페이지네이션은 실제 요구가 생기면 추가합니다. [공통 코드 재사용 가이드](reuse-guide.md) · [테스트 도구 설명](testing-guide.md)
