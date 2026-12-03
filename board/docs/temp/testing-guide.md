# 게시판으로 이해하는 TDD와 테스트 도구

2026-12-03 · v9.9 기준. **TDD는 개발 순서**, **Vitest·Jest·Playwright는 테스트 도구**입니다. 먼저 역할을 구분하면 어떤 도구를 언제 사용할지 이해하기 쉽습니다.

## 1. 현재 TDD를 적용하고 있나요?

**일부 작업에 적용하고 있습니다. 프로젝트 전체가 전면 TDD인 것은 아닙니다.**

```text
Red       원하는 동작을 테스트로 작성하고 실패 확인
Green     테스트를 통과시키는 코드 구현
Refactor  동작을 유지하며 구조 개선 후 다시 검증
```

게시판에서는 “전체 검색을 다시 누르면 최신 글이 보여야 한다”는 테스트를 먼저 실패시킨 뒤, 최신 결과를 요청하도록 수정했습니다. DB 연결 대기 제한·세션 조회 최소화·검색 버튼 초기화 상태도 실패를 확인한 뒤 보완했습니다.

테스트를 나중에 추가하는 것도 유용하지만, 테스트가 있다는 사실만으로 TDD라고 부르지는 않습니다.

| 현재 프로젝트      | 상태                                          |
| ------------------ | --------------------------------------------- |
| Playwright 러너    | 25개 통과. 브라우저·계약·구조·캐시 검사 포함  |
| Node HTTP 검사     | 3개 통과                                      |
| DB·연결 통합 검사  | 12개 통과                                     |
| Vitest + RTL + MSW | 단위 24개·컴포넌트 21개. Jest는 도입하지 않음 |

v9.9에서 위 검사가 모두 통과했고 타입·lint·프로덕션 빌드도 통과했습니다. 상세 결과는 README와 notes에 기록합니다. 브라우저 설정은 Chromium이며 코드 커버리지 측정 결과는 없습니다.

## 2. 각 도구는 무엇을 하나요?

| 도구           | 역할                                       | 게시판에서의 사용 예시                                  |
| -------------- | ------------------------------------------ | ------------------------------------------------------- |
| **Vitest**     | 테스트 실행·결과 비교·mock을 제공하는 러너 | 검색 조건 변환, 잘못된 페이지 번호 보정, 입력 검증 검사 |
| **Jest**       | Vitest와 역할이 겹치는 테스트 프레임워크   | 함수·컴포넌트 검사, mock·snapshot 검사                  |
| **RTL**        | 사용자 관점에서 React 화면을 검사하는 도구 | 검색어 입력→버튼 클릭→오류 메시지 표시 확인             |
| **MSW**        | HTTP 요청에 가짜 API 응답을 제공하는 도구  | 빈 목록·401/403·500 오류·지연 응답 재현                 |
| **Playwright** | 실제 브라우저를 조작하는 테스트 프레임워크 | 로그인→작성→관리자 숨김→공개 화면 차단 확인             |
| **node:test**  | Node.js 내장 테스트 러너                   | 실제 HTTP 서버와 PostgreSQL 저장소 통합 검사            |

**Vitest와 Jest는 대안 관계**에 가깝고, **RTL·MSW·Playwright는 함께 조합할 수 있습니다.** RTL과 MSW는 단독으로 테스트를 실행하는 러너가 아닙니다.

공식 문서: [Vitest](https://vitest.dev/guide/) · [Jest](https://jestjs.io/docs/getting-started) · [RTL](https://testing-library.com/docs/react-testing-library/intro/) · [MSW](https://mswjs.io/docs/quick-start) · [Playwright](https://playwright.dev/docs/intro).

## 3. 하나의 요구를 여러 도구로 검사하기

**“API가 실패하면 오류 안내와 재시도 버튼을 보여야 한다”**는 요구를 예로 들어 보겠습니다.

```text
Vitest: 테스트 실행
RTL: 화면을 렌더링하고 버튼·메시지를 찾음
MSW: API에 500 오류 응답 제공
→ 세 도구를 조합해 오류 화면 동작 검증

Playwright:
실제 브라우저에서 같은 사용자 흐름을 검증
```

Vitest 대신 Jest를 선택해도 비슷한 조합을 만들 수 있습니다. Playwright 테스트는 별도로 실행하므로 모든 도구를 한 테스트에 넣는다는 뜻은 아닙니다.

브라우저 테스트는 **Playwright의 `page.route()`**, 새 컴포넌트 테스트는 **MSW**로 응답을 제어합니다. 서로 다른 테스트 계층입니다. 또한 MSW는 HTTP 모킹 도구이므로 **Prisma의 SQL·DB 제약·트랜잭션 검증을 대신하지 못합니다.**

## 4. 사용법은 어떻게 다른가요?

| 도구            | 기본 사용 순서                                                                      |
| --------------- | ----------------------------------------------------------------------------------- |
| **Vitest/Jest** | 업무 함수 import→입력 전달→기대 결과 비교. 설정 후 `npx vitest run` 또는 `npx jest` |
| **RTL**         | `render()`로 화면 표시→라벨/role로 입력창·버튼 찾기→조작·결과 확인                  |
| **MSW**         | 응답 handler 작성→테스트 환경에 연결→시작→테스트마다 handler 초기화→종료            |
| **Playwright**  | `page.goto()`로 이동→`getByRole()` 등으로 요소 찾기→`click()`→결과 확인             |

아래는 이해를 위한 짧은 예시입니다. Vitest·RTL·MSW 설정은 프로젝트에 추가했습니다. Jest 예시는 대안 설명이며 설치하지 않았습니다.

### Vitest · 작은 규칙 검사

실제 [페이지 보정 테스트](../../ui/tests/unit/admin-conditions.test.ts)를 줄이면 다음과 같습니다.

```ts
import { expect, test } from 'vitest'
import { loadConditions } from '@/features/admin-posts/search-params'

test('잘못된 페이지 번호는 첫 페이지로 보정한다', () => {
  expect(loadConditions({ page: '-1' }).page).toBe(1)
  expect(loadConditions({ page: '2' }).page).toBe(2)
})
```

Jest 환경에서는 `@jest/globals`의 test/expect로 비슷하게 작성합니다. 다만 Next.js 설정·모듈 변환·mock 차이가 있어 import만 바꾼다고 전체 테스트가 이전되지는 않습니다.

### RTL · 화면 입력과 클릭 검사

다음은 SearchBox 컴포넌트가 입력값을 onSearch로 전달한다는 가정의 테스트 본문입니다. Vitest+RTL+user-event와 DOM 환경 설정이 필요합니다.

```tsx
const onSearch = vi.fn()
const user = userEvent.setup()
render(<SearchBox onSearch={onSearch} />)

await user.type(screen.getByLabelText('제목 검색'), 'Prisma')
await user.click(screen.getByRole('button', { name: '검색' }))

expect(onSearch).toHaveBeenCalledWith('Prisma')
```

컴포넌트 내부 state보다 **사용자가 입력하고 확인하는 결과**를 검사합니다. 이 예시만으로 실제 API나 DB 연결까지 검증한 것은 아닙니다.

### MSW · API 오류 응답 재현

```ts
import { http, HttpResponse } from 'msw/http'

export const handlers = [
  http.get('http://localhost/api/posts', () =>
    HttpResponse.json({ error: '조회 실패' }, { status: 500 })
  )
]
```

이것은 handler 정의만 보여 주는 예시입니다. Node에서는 setupServer, 브라우저에서는 setupWorker에 연결해야 동작합니다. Node 테스트에서는 보통 다음 생명주기를 연결합니다.

```text
전체 시작 전: listen()
각 테스트 후: resetHandlers()
전체 종료 후: close()
```

URL·응답 형식은 실제 앱에 맞춥니다. 위 import는 문서 확인 시점의 [MSW Quick start](https://mswjs.io/docs/quick-start) 기준이며 설치 버전에 따라 확인합니다. 한 프로세스의 MSW 설정이 별도 Next.js 서버의 요청까지 자동 제어하지는 않습니다.

### Playwright · 실제 브라우저 검사

로그인된 임시 서버와 baseURL이 준비된 테스트 본문 예시입니다.

```ts
await page.getByLabel('제목 검색').fill('Prisma')
await page.getByRole('button', { name: '검색', exact: true }).click()
await expect(page.getByRole('status')).toContainText('검색 결과')
```

실제 서버 준비와 로그인까지 포함한 코드는 [board.spec.ts](../../ui/tests/board.spec.ts)에서 볼 수 있습니다. 실제 DB 연결까지 검사하는 흐름은 [database-http.integration.ts](../../ui/tests/database-http.integration.ts)에 있습니다.

## 5. 실무에서는 무엇이 선호되나요?

**널리 사용해 본 도구와 새 프로젝트에 적합한 도구는 같지 않을 수 있습니다.**

[State of JavaScript 2025](https://2025.stateofjs.com/en-US/libraries/testing/)는 Jest의 넓은 사용 경험과 Vitest의 빠른 성장을 설명합니다. 여기서 Usage는 **설문 응답자가 사용해 본 비율**이며, 한국 기업 전체의 현재 도입률이나 신규 프로젝트 선택률은 아닙니다.

아래는 도구의 기능과 유지 비용에 근거한 선택 기준입니다. 모든 회사의 선호 순위나 설문이 입증한 선택 이유는 아닙니다.

| 실무 상황                              | 선택할 만한 도구        | 이유                                       |
| -------------------------------------- | ----------------------- | ------------------------------------------ |
| 기존 Jest 테스트가 많은 팀             | **Jest 유지**           | 기존 테스트·설정·플러그인·팀 경험 활용     |
| 신규 TypeScript/ESM 프로젝트           | **Vitest 우선 검토**    | 개발 피드백과 모듈·설정 적합성 검토에 유리 |
| React 폼·UI 동작 검사                  | **Vitest/Jest + RTL**   | 사용자 관점의 입력·클릭·결과 검증          |
| 백엔드가 미완성이거나 오류 재현이 필요 | **MSW**                 | 응답을 정의하고 성공·실패·지연을 반복 재현 |
| 로그인·페이지 이동·핵심 사용자 흐름    | **Playwright**          | 실제 브라우저와 trace로 연결 문제 확인     |
| SQL·DB 권한·동시성·rollback            | **실제 DB 통합 테스트** | 모킹으로 확인할 수 없는 저장 동작 검증     |
| 단순 서버 검사와 의존성 최소화         | **node:test**           | Node 내장 기능으로 필요한 검증 수행        |

Jest를 사용한다고 낡은 프로젝트인 것은 아니고, Vitest가 모든 프로젝트에서 더 빠르다는 보장도 없습니다. 도입·이전 비용과 실제 실행 결과를 함께 판단합니다.

## 6. 이 게시판에 권장하는 조합

```text
작은 함수·입력·정책      → Vitest
React UI 한 부분        → Vitest + RTL
API 성공·실패·지연      → MSW
로그인·관리자·페이지 이동 → 기존 Playwright 유지
실제 SQL·권한·트랜잭션  → 기존 PostgreSQL 통합 검사 유지
```

현재도 작은 규칙 검사를 Playwright 러너에서 실행하고 있으므로, 단위 테스트가 전혀 없는 상태는 아닙니다. 먼저 **기존 테스트의 역할을 분류하고 빠른 피드백이 필요한 부분부터 보완**하는 편이 적절합니다. Vitest와 Jest를 같은 역할로 동시에 설치하거나 기존 테스트를 한 번에 모두 옮길 필요는 없습니다.

Vitest 도입은 Next.js를 Vite로 바꾸는 작업이 아닙니다. 또한 Next.js 공식 가이드는 async Server Component의 Vitest 지원 제약을 안내하며 E2E 검증을 권장합니다. [Next.js Vitest 가이드](https://nextjs.org/docs/app/guides/testing/vitest)

### v9.7에서 실제로 적용한 TDD

**요구:** 재시도 중에는 진행 안내를 보여 주고 중복 클릭을 막는다.

1. MSW로 첫 요청은 503, 재시도 요청은 대기 상태로 만든다.
2. RTL로 “다시 시도”를 누르고 “다시 조회 중…” 버튼과 진행 안내를 찾는다. 기존 화면에서 실패(Red).
3. 재시도 상태·비활성 버튼·진행 안내를 구현하고 통과(Green).
4. 성공 응답을 보내 목록 복구와 중복 요청 방지까지 확인한다.

실제 [관리자 화면 테스트](../../ui/tests/component/admin-list.test.tsx)는 검색 조건 유지, 새 검색의 첫 페이지 이동, 401/403, 자동·수동 재시도도 검사합니다. 기존 동작을 확인한 나머지 테스트는 **회귀 테스트**이며 이번에 모두 TDD로 만든 기능이라는 뜻은 아닙니다.

설정은 [vitest.config.ts](../../ui/vitest.config.ts), HTTP 모킹 생명주기는 [api-setup.ts](../../ui/tests/support/api-setup.ts)에 있습니다. MSW 3에서는 미처리 HTTP를 `onUnhandledFrame: 'error'`로 실패시키고, 테스트마다 handler·DOM·QueryClient를 정리합니다. 이는 설치 버전에 맞춘 설정입니다.

### v9.8 · 요청 상태는 라이브러리에 맡기기

v9.7의 별도 `retrying` 상태와 버튼 유지 구현은 제거했습니다. 테스트도 “특정 버튼을 계속 보여 준다”에서 **오류→로딩→목록 복구**라는 사용자 결과를 확인하도록 바꿨습니다.

```text
인증 오류 경계: 401·403이면 검색·캐시를 숨기고 로그인 안내
└ 제목·검색 폼 (일반 조회 오류에는 유지)
  └ QueryErrorResetBoundary: Query의 오류 복구 허용
    └ ErrorBoundary: 조회 실패 안내와 재시도
      └ Suspense: 표시할 데이터가 없으면 공통 로딩
        └ useSuspenseQuery: 데이터 표시 / isFetching으로 갱신 표시
```

“다시 시도”는 React 오류 경계와 Query 오류를 함께 초기화합니다. 검색 조건이 바뀌거나 같은 조건으로 검색을 다시 제출해도 일반 오류 경계를 복구합니다. 인증 경계는 URL 변경으로 풀지 않아 이전 캐시가 다시 보이지 않게 합니다. 캐시가 있는 재조회는 자동으로 Suspense 로딩으로 바뀌지 않으므로 `isFetching`으로 표시하고, 최종 오류는 명시적으로 경계에 전달합니다.

`useSuspenseQuery`는 현재 버전에서 취소를 지원하지 않습니다. 검색 조건별 query key로 응답을 분리하고, 이전 응답이 늦게 도착해도 새 목록을 덮어쓰지 않는지 검사했습니다. Suspense 자체가 자동 재시도 정책이나 서버 인가를 대신하지는 않습니다. [TanStack 공식 가이드](https://tanstack.com/query/latest/docs/framework/react/guides/suspense)

v9.9에서는 이 조합을 공통 QueryBoundary로 옮겼습니다. 가상의 두 메뉴를 동시에 렌더링해 한쪽의 로딩·오류·재시도가 다른 쪽에 간섭하지 않는지 추가 검사합니다. 인증 경계는 보호 레이아웃에서 한 번 공유합니다. [재사용 구조와 다른 기능의 공통화](reuse-guide.md)를 참고합니다.

## 7. 현재 실행할 수 있는 명령

`board/ui`에서 실행합니다.

```bash
npm run test:fast
# Vitest 전체 45개: 단위 24개 + 컴포넌트 21개
# 따로 실행: npm run test:unit / npm run test:component
# 저장할 때 재실행: npm run test:watch

npm run test:all
# 테스트 타입 검사 + lint + npm test + Playwright (DB는 별도)

npm test
# 빠른 테스트 + 빌드 + Node HTTP 검사

npm run test:browser
# Playwright 전체 검사. 운영 모드 검사는 최신 빌드 필요

bash scripts/test-database.sh
# Docker 임시 PostgreSQL 준비 → migration → DB/연결 검사 → 정리
# 최신 빌드와 Chromium 필요
```

`npm test`가 브라우저·DB 검사까지 모두 실행하지는 않습니다. 테스트에는 사용자 DB 대신 임시 데이터와 서버를 사용합니다.

테스트 범위도 함께 구분해 주세요. **단위**는 작은 규칙, **컴포넌트**는 UI 한 부분, **통합**은 여러 부분의 연결, **E2E**는 전체 사용자 흐름을 검사합니다. API를 모킹한 UI 테스트가 실제 서버 인가나 DB 저장까지 보장하지는 않습니다. 커버리지 역시 실행된 코드의 지표이며, 버그가 없다는 보증은 아닙니다.

현재 설정과 기록: [package.json](../../ui/package.json) · [Playwright 설정](../../ui/playwright.config.ts) · [작업 노트](../notes.md).
