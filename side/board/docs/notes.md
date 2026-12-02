# 진행 기록과 학습 노트

## 목차

- [버전별 작업 기록](#버전별-작업-기록)
- [학습 기록](#학습-기록)
  - [Node.js와 HTTP](#nodejs와-http)
  - [TypeScript](#typescript)
  - [npm과 설정 파일](#npm과-설정-파일)
  - [React와 Vite](#react와-vite)
    - [컴포넌트와 JSX](#컴포넌트와-jsx)
    - [Hook과 상태](#hook과-상태)
    - [자주 쓰는 용어와 패턴](#자주-쓰는-용어와-패턴)
  - [Next.js](#nextjs)
  - [json-server](#json-server)
  - [React Hook Form과 Zod](#react-hook-form과-zod)
  - [Tailwind CSS와 shadcn/ui](#tailwind-css와-shadcnui)
  - [검색과 페이징](#검색과-페이징)
  - [회원과 권한](#회원과-권한)
- [다음 계획](#다음-계획)

---

## 버전별 작업 기록

### 2026-12-02 · 2차 리팩토링 · Bulletproof React 벤치마킹

**설계와 실행 계획** · 참고 저장소 `9506629e`의 실제 Next.js 예제에서 API 모듈, 공통 폼·표, 설정, 의존 제한을 재검토했습니다. Next.js 14·React 18·Zod 3용 코드를 복사하지 않고 현재 Next.js 16·React 19·Zod 4와 FO/BO 독립 인증에 맞춥니다. 공유 업무 코드 `domain`과 범용 부품 `common`을 구분하고, 기능 조합은 `app`이 담당합니다. 이번 작업은 기존 기능 유지와 재사용성 개선이며 새로운 관리자 업무 기능·전역 상태·인프라를 추가하는 단계는 아닙니다.

- [x] `config/paths.ts`와 서버 환경 검증 모듈을 만들고 주소·설정의 분산을 줄입니다. 환경 오류에는 비밀 값이 아닌 변수 이름만 표시합니다.
- [x] 게시글·회원의 공유 모델·저장소·세션을 `domain`으로 분리하고 FO 화면 조합을 `app/(board)/_components`로 이동합니다. 서버 파일은 `server-only` 경계를 유지합니다.
- [x] 공통 RHF 폼·필드·서버 오류 표시를 FO/BO에 적용합니다. 일반 입력은 `register`, MUI 입력은 `useController`를 유지하고 이중 제출·오류 시 입력 보존·접근성 연결을 검증합니다.
- [x] 공통 MUI 표는 행·열·셀 렌더링을 제공하고 관리자 열·정렬·경로는 기능에 남깁니다.
- [x] API를 작업별로 나누고 공통 JSON 응답 처리·Zod 응답 검증을 적용합니다. FO 서버 갱신과 BO Query·nuqs를 유지합니다.
- [x] ESLint로 `app → features → domain/common` 의존 방향·기능 간 직접 참조·서버 코드의 클라이언트 유입을 검사합니다. 기존 타입·HTTP·브라우저 검증과 새 경계 검증 후 README·notes·인수인계를 갱신합니다.

#### 1차와 비교해 달라진 점

| 영역 | 1차 상태 | 2차 결과 |
| --- | --- | --- |
| 공유 업무 코드 | 관리자 조회가 FO 저장소를, 게시글 저장소가 회원 서버 타입을 참조 | `domain/posts`와 `domain/auth`에 공개 계약·정책·서버 구현 배치. 게시글 저장소는 최소 `PostAuthor` 계약만 사용 |
| 화면 조합 | 게시글 기능 안에서 회원 UI와 세션까지 조합 | `app/(board)/_components/post-board.tsx`에서 기능 연결. 기능끼리 직접 가져오지 않음 |
| 폼 | FO마다 RHF·라벨·오류·제출 처리가 반복되고 MUI 필드만 공통화 | `useSchemaForm`·`Form`·`FormField`·`FormServerError`로 조합. 제출 잠금은 동기 ref로, 제출 UI는 RHF 상태로 처리 |
| 필드 접근성 | 각 폼이 오류 ID를 직접 작성 | 공통 HTML 필드의 `useId`로 라벨·설명·오류 연결. 기본 입력은 `register`, MUI는 기존 `useController` 유지 |
| 표 | 관리자 표에 열·셀·정렬과 MUI 마크업이 함께 존재 | `DataTable<Row>`에는 표시만 두고 `admin-post-columns.tsx`에 게시판 열·정렬·상세 링크 배치. `BaseEntity` 같은 업무 기반 타입을 요구하지 않음 |
| API | 기능별 단일 `api.ts`와 타입 선언으로 응답 사용 | 작업별 파일과 `requestJson(schema)`로 분리. 성공 상태라도 잘못된 JSON·스키마는 `ResponseFormatError`로 거부 |
| 설정 | 주소 문자열과 환경 값 접근이 분산 | `config/paths.ts`와 서버 전용 `getServerConfig()`로 모음. 환경 스키마는 비밀 값을 출력하지 않으며 쿠키·관리자 비밀번호를 브라우저에 전달하지 않음 |
| 경계 검사 | 개발자의 규칙 준수에 의존 | `npm run lint`에서 역참조·기능 간 참조·내부 순환 의존·클라이언트의 서버 import 검사. 실제 위반 예시를 넣는 테스트로 규칙 작동 확인 |

**재사용 예시** · 일반 폼은 `useSchemaForm(schema, options)`로 RHF를 만들고 `<Form form={form} onSubmit={save}>` 안에 `<FormField name="title" label="제목" />`와 `<FormServerError />`를 조합합니다. 현재 공통 훅은 입력·출력 타입이 같은 스키마를 대상으로 하며, 문자열을 숫자로 변환하는 등의 폼이 생기면 RHF의 변환 출력 타입을 별도로 확장합니다. `DataTable`은 `rows`, `columns`, `rowKey`, `label`을 받고 셀 렌더 함수를 호출합니다. 게시판 주소나 조회 함수를 알지 않습니다.

**벤치마킹 후 다르게 적용한 부분** · 참고 예제의 공통 폼과 선언형 표를 채택했지만, 모든 필드를 `Controller`로 바꾸거나 MUI를 교체하지 않았습니다. 예제의 공통 `api-client`가 알림 저장소와 서버 쿠키에 직접 의존하는 방식도 가져오지 않았습니다. 공통 HTTP 모듈은 업무와 알림을 모르고, 서버 쿠키는 `server-only` 모듈이 담당합니다. 예제의 광범위한 공통 API 타입 파일 대신 실제 공유 업무만 `domain`에 둡니다. 필요하지 않은 Redux/Zustand·Storybook·코드 생성기·무한 스크롤·FO Query 캐시는 추가하지 않았습니다.

**조회·갱신 기준** · FO 변경 요청은 공통 폼과 작업별 API를 사용하고 성공 시 기존 `router.refresh()`로 서버 데이터를 갱신합니다. BO는 읽기 전용이므로 사용하지 않는 mutation 훅을 만들지 않았습니다. 관리자 수정 API가 생기면 기존 `adminPostKeys`를 기준으로 관련 조건의 Query 캐시를 무효화합니다. 서버 필수 조회는 실패가 오류 경계로 전달되는 `fetchQuery`를 유지합니다.

**설정과 검사 범위** · ESLint 9·`eslint-config-next` 16.4.6·import 플러그인과 TypeScript resolver를 개발 의존성으로 추가했습니다. 참고 예제의 레거시 `.eslintrc`·`next lint` 대신 flat config·ESLint CLI를 사용합니다. 내부 순환 의존을 검사할 때 외부 패키지는 제외하고 SCC 전체 선계산을 끄므로 프로젝트 검사에 집중합니다. 클라이언트의 직접 서버 import는 ESLint, 간접 서버 의존은 Next.js의 `server-only` 빌드 경계가 검사합니다. 기존 `concurrently` 하위 의존성의 보안 알림은 이번 구조 변경에서 수정하지 않았습니다.

**검증** · Webpack 운영 빌드와 타입 검사, HTTP 통합 테스트 3개 및 Playwright 전체 13개를 통과했습니다. 기존 검색·정렬·URL·인증·404·모바일·Hydration/Suspense 회귀 외에 환경·주소·응답 계약 3개, 의존 경계 2개를 추가했습니다. FO 브라우저 테스트는 빈 입력의 라벨/오류 ID 연결, 저장 실패 입력 보존, 연속 `requestSubmit()`의 요청 1회 보장과 저장 중 Escape 차단까지 검증합니다. 임시 테스트 서버는 POSIX 프로세스 그룹으로 종료해 개발 서버의 자식 프로세스도 함께 정리하며, 보완 후 개발 모드 테스트를 다시 통과했습니다. 소스·새 테스트·설정의 lint/Prettier, 공백 오류와 문서 링크 검사도 통과했습니다. 실제 개발 서버를 기존 3000/3001 포트·`0.0.0.0` 호스트로 재시작하고, 사용자 목록 HTTP 200 및 관리자 로그인·검색·새로고침·로그아웃에서 hydration·nuqs·MUI 오류가 없음을 확인했습니다.

**커밋 범위** · 사용자 요청에 따라 `리팩터링: 2차 구조 정리와 공통 모듈 재사용성 개선`으로 정리합니다. `db.json`과 외부 bkit 테스트 사본은 제외합니다. 구조를 분리한 것이 실행 속도 개선 수치나 별도 공통 서버·CDN 배포를 의미하지는 않습니다. 후속 업무 기능은 관리자 게시글 숨김·복구·운영 기록입니다. 실제 커밋과 원격 반영 상태는 Git 기록으로 확인합니다.

**절차 누락과 다음 작업 기준** · 이번 2차 리팩토링에서는 bkit의 계획·설계·분석·보고 및 상태 갱신을 수행하지 않았습니다. 위 계획과 검증 기록을 bkit 수행 기록으로 간주하지 않습니다. 이후 작업은 시작 시 bkit과 Superpowers의 적용 절차를 확인하고, 공식 문서 또는 사용자가 제공한 참고 저장소의 파일·버전을 근거로 남깁니다. 문서에서 확인한 사실, 프로젝트에 맞춘 설계 판단, 실제 테스트 결과를 구분하며, 근거 없이 성능 개선을 단정하지 않습니다.

**확인한 원본** · [구조와 의존 규칙](https://github.com/alan2207/bulletproof-react/blob/9506629ed003a561c6627735480cce4994244bb4/docs/project-structure.md), [공통 폼](https://github.com/alan2207/bulletproof-react/blob/9506629ed003a561c6627735480cce4994244bb4/apps/nextjs-app/src/components/ui/form/form.tsx), [공통 표](https://github.com/alan2207/bulletproof-react/blob/9506629ed003a561c6627735480cce4994244bb4/apps/nextjs-app/src/components/ui/table/table.tsx), [API 변경 모듈](https://github.com/alan2207/bulletproof-react/blob/9506629ed003a561c6627735480cce4994244bb4/apps/nextjs-app/src/features/discussions/api/create-discussion.ts), [환경 검증](https://github.com/alan2207/bulletproof-react/blob/9506629ed003a561c6627735480cce4994244bb4/apps/nextjs-app/src/config/env.ts).

### 2026-12-01 · 1차 리팩토링 요약

**목표** · v6 FO와 v7 BO의 병합 이후, 화면에 섞여 있던 공통 설정·조회·표시 코드를 역할별로 나눴습니다. 다른 서비스에서도 공통 코드를 재사용하고, Next.js의 서버 렌더링과 브라우저 캐시를 함께 관리하기 위한 정리입니다.

| 영역 | 이전 | 1차 리팩토링 결과 |
| --- | --- | --- |
| 폴더 구조 | 루트 타입·API·컴포넌트와 서버 코드에 기능이 분산 | `app`은 경로 연결, `features/posts`·`auth`·`admin-posts`는 업무 기능, `common`은 재사용 UI·폼·공급자·유틸리티 담당 |
| 공급자 | 관리자 목록 안에 MUI·Query 설정이 포함 | 보호 레이아웃에서 인증 후 `admin/provider.tsx`로 MUI·nuqs·Query 조합, QueryClient 생성 정책은 공통 모듈로 분리 |
| 관리자 목록 | 한 컴포넌트에 검색·표·페이징과 조회 구성이 집중 | 검색 폼·열 설정·표·페이징·조건 링크·조회 훅·서버 조회로 분리 |
| URL과 캐시 | 조건 파싱·주소 생성과 초기 데이터 전달을 개별 처리 | nuqs로 검색·필터·정렬·페이지 조건 공유, 동일 Query 키로 서버 Hydration과 브라우저 캐시 연결 |
| 미리 가져오기 | 링크 이동 후 조회에 의존 | 마우스·키보드 접근 의도에 따라 API·경로 prefetch, FO 작성·수정 폼은 지연 로딩 |
| Next.js 상태 처리 | 로딩·오류·없는 주소의 처리 범위가 불명확 | FO 목록 자동 Suspense, BO 목록 Suspense, 오류 재조회·전역 오류·FO/BO 404 분리 |
| 인증과 서버 경계 | 화면·API의 인증 확인과 서버 코드 경계가 분산 | FO/BO 독립 인증 유지, 보호 라우트 그룹·API 권한 검사·요청 내 인증 중복 제거·`server-only` 표시 |
| 검증 | HTTP 중심 통합 테스트 | 임시 DB 기반 브라우저·URL/캐시 테스트 추가, 개발 Turbopack의 hydration·nuqs·MUI 오류와 키보드 탐색도 확인 |

**효과와 한계** · 기능 변경 시 수정할 위치와 공통 코드의 재사용 범위가 명확해졌고, 조회 조건과 캐시 규칙을 한곳에서 관리합니다. 처리 시간이나 번들 크기의 개선 수치를 측정한 것은 아닙니다. `common`은 아직 같은 프로젝트 안의 모듈이며 별도 패키지·공통 서버·CDN 배포는 후속 작업입니다. 사용하지 않는 Zustand·세션 공급자·중첩 쿼리 직렬화는 추가하지 않았습니다.

**커밋 범위** · 이번 1차 정리의 코드·설정·라이브러리·테스트·README·학습 노트·인수인계를 함께 기록합니다. 사용자 로컬 게시글이 담긴 `db.json`과 게시판 밖 bkit 테스트 사본은 제외합니다. 관리자 숨김·복구와 운영 기록 등 새 업무 기능은 다음 요청에서 진행합니다. 상세 설계와 검증 근거는 아래 항목에 이어집니다.

**커밋 전 재확인** · `npm run typecheck`, 소스·새 테스트·설정의 Prettier 검사와 `git diff --check`가 통과했습니다. 기존에 검증한 Webpack 운영 빌드로 HTTP 테스트 3개를 재실행했고, `npm run test:browser` 전체 8개도 개발 Turbopack 검증을 포함해 통과했습니다. 문서의 로컬 파일 링크도 확인했습니다.

### 공급자와 공통 모듈 분리

**개발 서버의 nuqs·hydration 오류 확인** · 장시간 실행 중인 개발 서버에서 `[nuqs] nuqs requires an adapter`가 서버 렌더링 중 먼저 발생했고, 이어서 `NuqsAdapter` 내부의 Suspense와 서버 HTML이 달라졌다는 hydration 오류가 표시됐습니다. 같은 서버에서 HMR WebSocket 연결 실패도 확인했습니다. 공급자 코드를 바꾸지 않고 기존 `npm run dev -- --hostname 0.0.0.0` 설정으로 서버를 정상 재시작한 뒤 실제 `/admin` 로그인·검색·새로고침을 확인했으며 nuqs·hydration 오류가 재현되지 않았습니다. 현재 증거는 누적된 개발 서버 상태 문제를 가리키며 정확한 내부 상태 손상 원인은 확정하지 않았습니다. SSR을 끄거나 hydration 경고를 숨기는 처리는 추가하지 않았습니다.

**회귀 검증 보완** · 개발 테스트가 기존에는 MUI 경고만 수집했으므로 `pageerror`와 nuqs·hydration 콘솔 오류도 실패 조건에 추가했습니다. 실제 개발 명령과 동일한 Turbopack을 기본으로 사용하고, 목록 및 검색·정렬 URL의 새로고침을 확인합니다. `BOARD_TEST_BUNDLER=turbopack npx playwright test tests/admin-development.spec.ts`가 통과했습니다. 임시 소스가 연결하는 `node_modules`는 Turbopack의 추가 루트로 명시합니다. 필요하면 `BOARD_TEST_BUNDLER=webpack`으로 비교할 수 있습니다.

**MUI 사용자 정의 링크 보완** · 초기화 `Button`과 페이지 `PaginationItem`의 `component={AdminConditionLink}`는 실제로 `<a>`를 렌더링합니다. MUI가 네이티브 버튼으로 처리하지 않도록 두 곳에 `nativeButton={false}`를 명시하고 `role="link"`로 링크 의미를 유지했습니다. 정렬 `TableSortLabel`은 이미 비네이티브 버튼을 기본으로 사용하므로 유지했습니다. 운영 테스트에 링크의 버튼 전용 속성 유무를 확인하는 회귀 검증을 추가했으며, 별도 개발 모드 테스트는 MUI 경고와 페이지 키보드 탐색·검색 초기화·정렬을 확인합니다. 개발 서버 테스트는 임시 소스 사본과 저장소를 사용해 실행 중인 로컬 서버와 충돌하지 않습니다.

**FO의 Suspense 경계** · `src/app/(board)/loading.tsx`를 두면 Next.js가 목록 페이지를 자동으로 Suspense로 감쌉니다. 따라서 `page.tsx`에 `<Suspense>`가 직접 보이지 않아도 느린 서버 조회 동안 로딩 화면을 스트리밍합니다. 현재 목록과 회원 정보는 `Promise.all`로 함께 조회하며 별도 경계가 필요한 독립 영역은 없어 중복 경계를 추가하지 않습니다. 상세 페이지는 없는 게시글의 HTTP 404를 먼저 결정하도록 조회 전 스트리밍 경계를 두지 않습니다.

**변경 전** · 관리자 목록 `admin-list.tsx`가 목록 표시와 QueryClient 생성, MUI 캐시와 테마 설정까지 담당했습니다. 다른 관리자 화면에서 같은 설정을 사용하려면 공급자 구성을 반복해야 했습니다.

**변경 후** · `app`은 URL과 레이아웃을 조합하고, `features/posts`, `features/auth`, `features/admin-posts`는 업무별 모델·API·컴포넌트·서버 처리를 소유합니다. 공통 UI·폼·상태 표시·공급자·HTTP 처리는 `common`으로 모았습니다. shadcn의 `components.json` 별칭도 변경해 새 컴포넌트가 공통 폴더에 생성됩니다. 관리자 목록은 검색 폼·표·페이징·조회 훅을 조합하며 열 정의는 표 모듈에 둡니다.

**QueryClient** · `common/lib/query-client.ts`가 생성과 재시도 설정을 담당합니다. 서버에서 매 요청 새 캐시를 만들고, 브라우저의 `QueryProvider`는 Suspense보다 위에서 `useState`로 인스턴스를 유지합니다. 보호 레이아웃을 벗어나면 공급자와 캐시도 폐기합니다. `staleTime`은 30초이며, `environmentManager.isServer()`로 서버 재시도를 끄고 4xx는 재시도하지 않습니다. 브라우저 네트워크·5xx 오류는 한 번 재시도합니다. 수정 요청은 자동 재시도하지 않습니다.

**공통 경계** · `common`의 HTTP 클라이언트는 업무 URL을 모르며 상태 코드를 가진 `HttpError`와 취소 신호를 처리합니다. 실제 게시판·인증·관리자 API 경로는 각 기능의 `api.ts`에 둡니다. 재사용 UI는 게시판 타입을 참조하지 않습니다. `common/server`의 서버 전용 기능은 CDN으로 그대로 배포할 수 없으며, 추후 UI 패키지와 서버 모듈을 별도로 배포해야 합니다.

**추가 방법** · 클라이언트 훅이나 브라우저 API를 쓰는 공급자는 클라이언트 컴포넌트에 두고, 필요한 경로의 `provider.tsx`에서 조합합니다. FO와 BO 모두 필요할 때만 공통 범위로 옮깁니다. 도메인에 독립적인 로직은 `common`에, 관리자 전용 설정은 `admin`에 두고, 서버 요청 간 데이터 격리와 로그인·로그아웃 및 페이지 이동 후 캐시를 확인합니다.

**참고한 실제 파일** · [provider.tsx](https://github.com/shoon0615/pr_psts/blob/main/frontend/app/(default-layout)/provider.tsx), 같은 경로의 `layout.tsx`·`loading.tsx`·`error.tsx`·`not-found.tsx`, `shared/lib/react-query.ts`, `shared/components/provider/session.tsx`, `features/snack`의 query·hook·service를 확인했습니다. 공급자 조합, URL과 조회 키 공유, 서비스 분리 패턴을 적용했습니다. 원본의 `ReactQueryStreamedHydration` 사용 부분은 주석 처리되어 있습니다.

#### 적용한 기능과 선택 이유

| 기능 | 현재 적용과 이유 |
| --- | --- |
| QueryClient·QueryClientProvider·environmentManager | 공통 생성 설정과 공급자 분리, 서버/브라우저 재시도 구분, 요청별 캐시 격리 |
| Hydration | `AdminPostsResults`에서 서버 `fetchQuery` → `dehydrate` → `HydrationBoundary`로 결과와 조회 시각 전달. 기존 `initialData` 전달을 제거하여 첫 화면 중복 요청과 오래된 초기값 문제를 줄임 |
| ReactQueryStreamedHydration | 실험 패키지 대신 기존 안정 API인 `HydrationBoundary`와 서버 Suspense를 사용. 현재 서버 컴포넌트가 직접 조회하는 구조에서 동일 목적을 충족 |
| Suspense·loading | FO `(board)/loading.tsx`, BO `(protected)/(list)/loading.tsx`와 목록 내부 Suspense로 느린 서버 조회 동안 상태 표시 |
| error·global-error | 경로별 재시도와 루트 레이아웃 오류 처리. 설치된 Next.js 16.4의 `retry()`는 서버 데이터를 다시 읽으므로 오류 상태만 지우는 `reset()`과 구분 |
| not-found | FO는 `/`, BO는 `/admin` 복귀 링크를 제공. 상세 조회는 404 판정 전에 로딩 스트림을 열지 않도록 목록에만 로딩 경계를 둠 |
| nuqs | `NuqsAdapter`, 공통 parser·loader·serializer와 `useQueryStates` 적용. 검색·필터·정렬·페이지의 URL·브라우저 뒤로 가기·새로고침 복원 규칙 통일 |
| qs | 현재 매개변수는 평면 문자열·정수이므로 nuqs와 `URLSearchParams`로 충분함. 중첩 필터·배열 직렬화 계약이 생기면 검토 |
| ReactQueryDevtools | 개발 모드에서만 동적 import. `process.env.DEV` 대신 Next.js가 제공하는 `NODE_ENV`로 제어 |
| SessionProvider | 원본은 NextAuth의 세션을 경로 변경마다 다시 조회함. 현재는 서버 쿠키 세션으로 화면·API 권한을 검사하므로 복사하지 않음. 서버 `cache()`로 레이아웃과 페이지의 관리자 세션 확인을 요청 안에서 중복 제거. 클라이언트 메뉴 등 여러 컴포넌트가 세션 표시를 공유하게 되면 별도 공개 세션 DTO와 공급자 검토 |
| 지연 로딩 | FO 글쓰기·수정 폼을 `next/dynamic`으로 분리해 대화상자를 열 때 로드 |
| 서버 경계 | 저장소·회원 세션·관리자 인증에 `server-only` 적용, 관리자 페이지 검색 엔진 색인 방지 |

#### 조회와 prefetch 흐름

1. `/admin` 진입 시 보호 레이아웃과 페이지에서 관리자 세션을 검사합니다. 세션 확인은 요청 내부에서만 재사용하고 API도 매번 검증합니다.
2. 서버에서 URL을 파싱하고 게시글을 조회하여 Query 캐시를 hydrate합니다. 서버 조회에는 `fetchQuery`를 사용해 실패가 오류 경계로 전달되게 합니다. `prefetchQuery`는 오류를 삼키므로 최초 필수 조회에는 사용하지 않습니다.
3. 검색 폼의 초안은 RHF가 관리하며 제출 시 Zod로 검사합니다. nuqs는 `history: 'push'`, `shallow: true`로 URL을 바꾸고, Query는 변경된 조건의 API만 조회합니다. RSC를 함께 요청하는 이중 조회를 피합니다. 검색·정렬 변경은 첫 페이지로 돌아갑니다.
4. BO 페이지·정렬·초기화 링크에 마우스를 올리거나 키보드 포커스를 주면 같은 query options로 `prefetchQuery`합니다. 클릭하면 신선한 캐시를 재사용합니다. 수정 키 클릭과 새 탭은 일반 링크 동작을 유지합니다.
5. FO 목록의 상세·페이지 링크와 BO 상세 링크는 공통 `IntentLink`가 Next.js 경로 prefetch를 활성화합니다. 화면에 있는 모든 글을 미리 읽는 대신 접근 의도가 있는 경로만 읽습니다. Next.js 경로 prefetch는 운영 빌드에서 검증합니다.
6. 조회 중 표시·실패 재시도·빈 결과를 제공하며, 401/403이면 관리자 목록을 숨기고 로그인 링크를 표시합니다. 관리자 로그아웃은 서버 세션 종료 후 문서를 다시 열어 브라우저 캐시도 정리합니다.

FO는 서버 렌더링과 기본 GET 검색을 유지하므로 Query 캐시를 중복 도입하지 않았습니다. 폼의 변경 결과는 기존 `router.refresh()`로 반영합니다. 낙관적 수정, 전역 Zustand, 별도 SessionProvider는 실제 공유 상태·수정 API 요구가 생겼을 때 도입합니다.

**참고 문서** · [TanStack 서버 Hydration](https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr), [nuqs 서버 파서](https://nuqs.dev/docs/server-side), [nuqs URL 이력과 shallow 옵션](https://nuqs.dev/docs/options). Next.js의 로딩·오류·경로 사전 조회 동작은 설치된 `node_modules/next/dist/docs`에서도 확인했습니다.

**최종 검증 · 2026-12-01** · `npm run typecheck`, `npm run build -- --webpack`, `node --test server.test.mjs`의 3개 테스트가 통과했습니다. Playwright는 `npx playwright test tests/board.spec.ts tests/query.spec.ts`의 운영 브라우저 시나리오 5개·URL/캐시 검증 2개와 `npx playwright test tests/admin-development.spec.ts`의 개발 모드 1개, 총 8개를 통과했습니다. 최초 Hydration 중복 요청 방지, prefetch 캐시 재사용, 검색·정렬·작성자 필터, 뒤로 가기·새로고침, 인증 만료 시 데이터 숨김, 로그아웃 후 접근 제한, 서버 오류 재조회·스트리밍 로딩, 모바일 표시, FO·BO 상세 및 미등록 관리자 주소의 404를 확인했습니다. FO 회원가입·로그인·지연 로딩 폼의 작성·수정·삭제와 저장 실패 시 입력 보존, 개발 모드의 MUI 경고 부재·링크 속성·키보드 탐색도 검증했습니다. 모든 테스트는 임시 DB·계정·포트를 사용하며 사용자 `db.json`은 변경하지 않습니다.

**실패 원인과 보완** · 중단 당시 실패했던 두 테스트는 MUI 정렬 요소의 실제 접근성 역할이 `button`인데 `link`로 찾았던 문제와, 앱 오류 선택자가 Next.js route announcer까지 선택했던 문제였습니다. 실제 역할로 조회하고 `main` 영역의 오류로 범위를 좁혀 전체 동작을 다시 검증했습니다. 미등록 `/admin/*` 주소도 BO의 404와 관리자 복귀 링크를 사용하도록 보완했습니다.

**환경과 후속 작업** · Chromium과 시스템 라이브러리를 설치하고 최종 코드로 운영 빌드를 다시 생성했습니다. 기본 Turbopack은 이 실행 환경의 자식 프로세스 포트 바인딩 제한으로 완료하지 못해 Webpack으로 검증했습니다. `src`의 TypeScript/TSX와 새 테스트·설정은 Prettier 검사를 통과했습니다. 기존 `server.test.mjs` 등의 전체 포맷 차이는 별도 정리 대상으로 남깁니다. 이번 변경은 1차 리팩토링 커밋 범위에 포함하며 실제 로컬·원격 상태는 `git status --short --branch`로 확인합니다. 관리자 숨김·복구, 공개 상태 필터·운영 기록과 실제 DB·운영 인증은 별도 요청 시 진행합니다.

### 2026-12-01 · 관리자 로그인 이동 주소 수정

**변경** · 관리자 로그인 성공·실패와 로그아웃 응답이 접속 주소의 호스트를 포함한 절대 URL 대신 같은 사이트의 상대 경로를 반환합니다. 브라우저가 처음 접속한 주소를 기준으로 이동하므로 `0.0.0.0`으로 서버를 실행해도 내부 수신 주소가 이동 대상이 되지 않습니다.

**확인** · 통합 테스트에서 세 응답의 `Location`과 HTTP 303을 확인합니다. 향후 도메인이나 프록시를 연결하면 실제 배포 환경에서도 HTTPS 쿠키와 요청 출처 처리를 함께 확인해야 합니다.

### 2026-11-30 · v7.4 · FO 병합과 관리자 권한

**요약** · v6 회원 기능과 v7 관리자 목록을 병합했습니다. 관리자 목록·상세와 API는 FO 회원과 독립된 관리자 로그인과 세션을 사용합니다.

**흐름** · 관리자 로그인 → 별도 관리자 세션 발급 → 화면·API가 서버에서 관리자 세션 확인. FO 회원가입이나 로그인만으로 관리자 접근 권한이 생기지 않습니다. 인증되지 않은 화면 요청은 관리자 로그인으로 이동하고 API는 401을 반환합니다.

**실습** · 개발 서버에서 `/admin`을 열고 테스트 계정 `admin` / `admin1234`로 로그인합니다. IP 제한은 아직 없으며 실제 운영 인증과 IP 제한은 별도 검토합니다.

**검증** · 임시 계정으로 관리자 로그인·로그아웃, 비회원·일반 회원의 직접 접근 제한과 기존 게시판 기능을 `npm test`로 확인했습니다. 이후 공급자 리팩토링의 Playwright 회귀 검증에서 FO·BO 브라우저 흐름도 확인했습니다.

[계획](01-plan/features/bo-admin-access.plan.md) · [설계](02-design/features/bo-admin-access.design.md) · [분석](03-analysis/bo-admin-access.analysis.md) · [완료 보고](04-report/bo-admin-access.report.md)

### 2026-11-30 · 공통 코드 경계

**변경** · 게시판에 종속되지 않는 React Hook Form·MUI 입력 필드를 `src/common/components/form/`으로 옮겼습니다. 관리자 검색 조건과 API는 `features/admin-posts`에 남깁니다.

**이유** · 다른 서비스에서 재사용할 수 있는 UI와 게시판 업무 규칙을 구분하기 쉽습니다. [공통 코드 가이드](temp/common-guide.md)에 공통 패키지, 서버, CDN의 역할과 나중에 분리할 때의 기준을 정리했습니다. 폴더 이동 자체가 별도 서버나 CDN 배포를 뜻하지는 않습니다.

### 2026-11-30 · 관리자 기능 구조 분리

**변경** · 관리자 화면과 API가 함께 사용하는 코드가 `app/admin`과 `server`에 흩어져 있던 구조를 `features/admin-posts`의 화면·조회 훅·URL 조건·서버 조회로 정리했습니다. `app`의 페이지와 API는 각 기능을 연결하는 진입점으로 유지합니다. 화면·상세·API에 반복된 개발용 미리보기 조건은 서버 함수로 모았습니다.

**이유** · 서버 코드가 라우팅 폴더 안의 타입을 참조하던 의존을 없애고, 관리자 기능을 바꿀 때 관련 코드를 한곳에서 찾을 수 있습니다. 이 정리는 성능 향상을 측정한 것이 아니라 구조 개선입니다. 브라우저 요청은 조회가 취소되면 함께 중단할 수 있도록 신호를 전달합니다.

**참고** · [pr_psts의 관리자와 유사한 기능 구조](https://github.com/shoon0615/pr_psts/tree/main/frontend/features/snack)는 `components`, `hooks`, `queries`, `services` 등을 기능별로 모으고 공통 코드를 `shared`에 둡니다. [Next.js 구조 가이드](https://nextjs.org/docs/app/getting-started/project-structure)는 라우팅 밖에 코드를 두거나 기능별로 모으는 여러 방식을 허용합니다. [Next.js Commerce 예시](https://github.com/vercel/commerce)는 `app`, `components`, `lib`를 구분합니다. 이 게시판에는 실제 필요한 경계만 적용했습니다.

### 2026-11-28 · 관리자 화면 구조 개선

**요약** · 관리자 검색 폼을 목록에서 분리하고 React Hook Form의 `useController`를 사용하는 공통 텍스트·선택 필드를 만들었습니다. 작성자 선택지와 표 열은 데이터로 정의합니다.

**이유** · 입력과 오류 처리 방식을 재사용하고, 필드나 표 열을 추가할 때 해당 설정과 역할을 찾아 수정하기 쉽습니다. `Controller`와 `useController`는 같은 필드 연결을 제공하며, 이번에는 공통 컴포넌트 안에서 연결을 감추기 쉬운 `useController`를 사용했습니다. 이것은 유지보수 구조 개선이며 렌더링 속도 향상을 측정한 결과는 아닙니다.

**설정** · Prettier 설정과 `npm run format`, `npm run format:check`를 추가했습니다. 새 폼 파일의 형식 검사는 통과했습니다. 기존 파일의 형식 차이는 일괄 수정하지 않았으므로 전체 `format:check`는 아직 실패합니다. 코드의 재사용 경계에는 JSDoc 형식의 설명을 추가했습니다.

**참고한 구조** · `pr_psts/frontend`의 기능별 컴포넌트와 공통 폼·`useController`, Prettier 설정을 참고했습니다. `pr_board_fo_ui2`는 게시판 그리드와 열 데이터를 분리했고, `docker_project/nextjs/board`는 기능별 폴더와 폼을 사용합니다. `docker_project/frontend`는 Vite 기본 구조여서 이번 폼 추상화에 직접 적용할 패턴은 없었습니다. 참고 프로젝트 전체를 복사하지 않고 현재 사용하는 필드만 구현했습니다.

**검증** · `npm test`와 타입 검사가 통과했습니다. 브라우저에서 검색어 입력·작성자 선택·오류 표시를 확인하는 일은 남았습니다.

[계획](01-plan/features/bo-structure.plan.md) · [설계](02-design/features/bo-structure.design.md) · [분석](03-analysis/bo-structure.analysis.md) · [완료 보고](04-report/bo-structure.report.md)

### 2026-11-28 · v7.3 · 관리자 목록 필터와 정렬

**요약** · 작성자 지정 여부와 제목 검색을 함께 적용하고 세 열을 정렬합니다. React Hook Form·Zod로 입력을 검증하고 TanStack Query로 조건별 조회를 관리합니다.

**흐름** · 주소의 조건 → 제목·작성자 필터 → 열 정렬 → 5개 단위 페이지 분리 → 표 표시. `/api/admin/posts`와 화면은 같은 조회 함수를 사용하고, API도 개발용 미리보기 조건을 적용합니다. 검색·필터·정렬을 바꾸면 첫 페이지로 이동하며 새로고침해도 주소의 조건을 복원합니다.

| 도구 | 사용하는 이유 |
| --- | --- |
| React Hook Form | 검색어와 작성자 선택의 입력 상태를 관리합니다. |
| Zod와 `@hookform/resolvers` | 검색어 길이와 작성자 선택값을 검증합니다. |
| TanStack Query | 검색·필터·정렬·페이지 조합을 키로 조회 결과를 캐시합니다. |
| MUI Table | 기존 표에 정렬 버튼을 추가합니다. |

**확인** · 통합 테스트와 타입 검사가 통과했습니다. 브라우저에서 선택 입력, 정렬과 모바일 화면을 확인하는 일은 남았습니다. `/admin`에서 작성자를 선택하고 검색한 뒤 열 제목과 페이지를 눌러 주소의 조건이 유지되는지 실습할 수 있습니다.

[계획](01-plan/features/bo-list-query.plan.md) · [설계](02-design/features/bo-list-query.design.md) · [검증](03-analysis/bo-list-query.analysis.md) · [완료 보고](04-report/bo-list-query.report.md)

### 2026-11-28 · v7.2 · 관리자 목록에 MUI 적용

**요약** · 관리자 목록의 표와 검색창에 MUI를 적용하고 처음·이전·번호·다음·마지막 페이지 이동을 추가했습니다. 검색어와 페이지당 5개 표시는 유지합니다.

**이유** · 자주 쓰는 화면 부품을 일관되게 구성하고 여러 페이지를 번호로 이동할 수 있습니다. 설치한 패키지와 예시는 [MUI 가이드](temp/mui-guide.md)에 있습니다.

**자세히** · MUI Table·TextField·Button·Pagination을 사용했습니다. 글이 50개면 첫 페이지의 탐색은 `« ‹ 1 2 … 9 10 › »` 형태이며, 페이지를 이동해도 검색어가 주소에 남습니다. 열 고정이나 일괄 편집이 필요해지면 MUI X Data Grid를 검토합니다.

**확인** · 당시 통합 테스트와 타입 검사, Chromium에서 검색·페이징·모바일 화면을 확인했습니다. bkit 계획·설계·검증 기록과 Superpowers의 테스트 주도 개발 방식을 사용했습니다.

[계획](01-plan/features/bo-list-controls.plan.md) · [설계](02-design/features/bo-list-controls.design.md) · [분석](03-analysis/bo-list-controls.analysis.md) · [완료 보고](04-report/bo-list-controls.report.md)

### 2026-11-28 · v7.1 · bkit을 적용한 관리자 목록

**요약** · bkit으로 계획·설계·검증·완료 문서를 남기면서 `/admin`에 읽기 전용 게시글 목록을 만들었습니다. 제목·작성자·작성일, 제목 검색, 최신순과 5개 단위 페이지를 제공합니다.

**이유** · 기능의 완료 기준과 구현 결과를 비교하고 다음 작업자가 결정과 검증 근거를 확인할 수 있습니다. 이전 작업 방식과의 차이는 [bkit 가이드](temp/bkit-guide.md#적용-전과-후)에 정리했습니다.

**자세히** · 작성자 정보가 없는 글은 `작성자 미지정`으로 표시합니다. 검색어와 페이지는 주소에 남아 새로고침해도 유지됩니다. bkit에서 기능 범위와 완료 기준을 계획하고 화면과 데이터 흐름을 설계한 뒤 구현 결과와 비교했습니다.

**확인** · 당시 통합 테스트와 타입 검사, 브라우저에서 목록·검색·페이지 이동을 확인했습니다. `npm run dev` 실행 후 `/admin`에서 검색 결과가 6개 이상이면 다음 페이지 이동을 확인할 수 있습니다. 현재 관리자 화면은 인증 전 개발용 미리보기입니다.

[계획](01-plan/features/bo-post-list.plan.md) · [설계](02-design/features/bo-post-list.design.md) · [분석](03-analysis/bo-post-list.analysis.md) · [완료 보고](04-report/bo-post-list.report.md)
### 2026-11-27 · 버전 6.4 · 회원과 권한

**요약** · 회원가입·로그인·로그아웃을 추가했습니다. 비회원은 목록과 상세를 읽을 수 있고, 로그인한 회원은 글을 쓰고 자기 글만 수정·삭제할 수 있습니다.

**확인 방법** · `npm test`로 가입과 로그인, 세션 폐기, 비회원 쓰기 거부, 다른 회원의 수정·삭제 거부, 작성자의 CRUD를 확인합니다.

### 2026-11-27 · 버전 6.3 · 검색과 페이징

**요약** · 목록에서 제목을 검색하고 최신 글부터 5개씩 조회합니다. 검색어와 페이지는 URL에 남습니다.

**확인 방법** · `npm test`로 제목 부분 일치, 제목과 본문의 구분, 정렬, 페이지 범위 보정과 기존 목록 API 응답을 확인합니다.

### 2026-11-27 · 버전 6.2 · Tailwind CSS와 shadcn/ui

**요약** · 게시판의 색상을 Tailwind 테마에 연결하고, 글쓰기·수정 폼과 화면 동작 버튼에 shadcn/ui 컴포넌트를 적용했습니다.

**이유** · 검색창과 페이지 이동 버튼을 만들 때도 같은 입력란, 버튼, 테마를 재사용할 수 있습니다.

**확인 방법** · 글쓰기 버튼에서 Enter로 다이얼로그를 열고 Escape로 닫습니다. 버튼에 포커스가 돌아오는지 확인합니다.

### 2026-11-27 · 버전 6.1 · React Hook Form과 Zod

**요약** · 글쓰기·수정 폼의 입력값, 오류, 제출 상태를 React Hook Form에서 관리합니다. 폼과 API는 같은 Zod 스키마를 씁니다.

**이유** · 제목과 본문 옆에서 입력 오류를 바로 볼 수 있고, 클라이언트와 서버에서 길이 규칙을 한곳에서 관리할 수 있습니다.

**확인 방법** · 빈 값으로 저장을 눌러 필드별 메시지를 확인합니다. `npm test`에서는 API가 잘못된 타입과 길이를 거부하고, 유효한 입력의 앞뒤 공백을 제거해 저장하는지 확인합니다.

### 2026-11-27 · 버전 5 · json-server 연결

**요약** · 게시글 저장소를 메모리에서 json-server의 `db.json`으로 바꿨습니다. Next.js의 목록·상세와 기존 게시글 API가 같은 저장소를 사용합니다.

**이유** · 개발용 REST API에 HTTP로 연결하고, 서버를 재시작한 뒤에도 작성한 글을 읽을 수 있습니다.

**확인 방법** · `npm test`는 임시 JSON 파일로 CRUD를 실행하고, json-server를 다시 시작한 뒤 API와 상세 화면에서 수정한 글을 확인합니다.

### 2026-11-27 · 버전 4 · Next.js 적용

**요약** · 목록은 `/`, 글 상세는 `/posts/{id}`에서 열리도록 Next.js App Router로 옮겼다. 기존 `/api/posts`와 `/api/posts/{id}`는 Route Handler가 처리한다.

**자세히** · 화면을 만드는 페이지와 JSON을 응답하는 API가 메모리 저장소를 공유한다. 입력 폼과 버튼은 React 클라이언트 컴포넌트에서 처리하며, 글은 서버 프로세스를 종료하면 사라진다.

**확인** · 타입 검사와 API 통합 테스트가 통과했다. 브라우저에서도 개발·빌드 모드 각각에서 글 작성, 상세 주소 직접 열기, 수정·삭제, 삭제된 주소의 404를 확인했다.

### 2026-11-27 · 버전 3 · React + Vite 적용

**요약** · 글 목록과 상세, 작성·수정 폼을 React 화면으로 옮겼다. 글을 조회하고 저장하는 기존 Node.js API는 그대로 사용한다.

**자세히** · 입력값과 게시글 목록을 React 상태로 관리한다. 개발 중에는 Vite가 화면을 제공하고 `/api` 요청을 Node.js로 전달한다. `npm start`로 실행하면 Vite로 빌드한 화면과 API를 Node.js가 한 포트에서 제공한다.

**확인** · `npm run typecheck`와 `npm test`가 통과했다. 브라우저에서도 빌드 모드와 개발 모드 각각에서 작성 → 상세 → 수정 → 새로고침 → 삭제를 확인했다.

### 2026-11-27 · 버전 2 · TypeScript 적용

**요약** · 화면과 서버 코드를 TypeScript로 바꿨다. 두 곳에서 [게시글 타입](../src/domain/posts/model.ts)을 공유한다.

**자세히** · 제목·본문과 서버가 붙이는 ID·작성일을 타입으로 표현했다. npm으로 컴파일러를 설치하고 빌드와 실행을 한 명령으로 묶었다.

**질문 · 서버의 입력 검사는 왜 남겨 두나요?** TypeScript는 실행 전에 코드의 타입을 검사한다. 브라우저나 외부 도구에서 실제로 들어온 JSON은 서버가 실행 중에 별도로 검사한다.

**확인** · `npm run typecheck`로 타입을 검사하고, `npm test`로 JavaScript 변환 후 API의 작성부터 삭제까지 확인한다.

### 2026-11-26 · 버전 1 · 첫 FO 게시판

**요약** · 빈 폴더에 글 목록·상세·작성·수정·삭제를 추가했다. Docker 밖의 브라우저에서 접속할 수 있도록 서버의 수신 주소를 실행할 때 선택하게 했다.

**자세히** · 글을 저장하면 브라우저가 제목과 본문을 JSON으로 보낸다. 서버는 입력을 확인하고 ID와 작성일을 붙여 메모리에 저장한다. 화면과 API를 한 서버에서 제공해 명령 하나로 실행할 수 있다. Docker에서는 포트를 연결해도 서버가 컨테이너 내부의 `127.0.0.1`만 듣고 있으면 밖에서 접속할 수 없어 `HOST=0.0.0.0`으로 실행한다.

| API                      | 하는 일          |
| ------------------------ | ---------------- |
| `GET /api/posts`         | 목록 조회        |
| `GET /api/posts/{id}`    | 상세 조회        |
| `POST /api/posts`        | 글 작성          |
| `PUT /api/posts/{id}`    | 제목과 본문 수정 |
| `DELETE /api/posts/{id}` | 글 삭제          |

---

## 학습 기록

### Node.js와 HTTP

**정의** · Node.js는 브라우저 밖에서 JavaScript를 실행하는 환경입니다. 브라우저의 JavaScript는 버튼 클릭에 반응하고, Node.js에서 실행되는 JavaScript는 요청을 받아 화면 파일과 게시글을 보냅니다.

**한눈에 보는 실행 흐름**

> `listen()` (서버 대기) → `fetch()` (브라우저 요청) → 입력 검사·저장 → JSON 응답 → 화면 갱신

```
`listen()` (서버 대기)
↓
`fetch()` (브라우저 요청)
↓
입력 검사·저장
↓
JSON 응답
↓
화면 갱신
```

예를 들어 **글 저장**을 누르면 브라우저가 `POST /api/posts`로 제목과 본문을 보냅니다. 서버는 글을 `Map`에 저장하고 새 글을 돌려줍니다.

| 자주 쓰는 문법과 기능                      | 게시판에서 하는 일                                                             |
| ------------------------------------------ | ------------------------------------------------------------------------------ |
| `import { createServer } from 'node:http'` | Node.js에 내장된 HTTP 서버 기능을 가져옵니다.                                  |
| `async` / `await`                          | 요청 본문 읽기처럼 시간이 걸리는 작업의 결과를 기다린 뒤 다음 줄을 실행합니다. |
| `try` / `catch`                            | 잘못된 JSON을 읽을 때 생기는 오류를 잡아 사용자에게 오류 응답을 보냅니다.      |
| `posts.set()` / `posts.get()`              | 글을 ID로 저장하거나 찾아옵니다.                                               |

위 문법과 기능은 [v3의 server.ts](https://github.com/shoon0615/test_project/blob/ad93a3c5/side/board/src/server.ts)의 `createServer()`와 `readPost()` 주변에서 볼 수 있습니다.

**실습** · 개발자 도구의 **Network** 탭을 열고 글을 저장합니다. `POST /api/posts` 요청에는 제목·본문, `201` 응답에는 새 ID·작성일이 있는지 확인하세요. [HEROPY · Node.js와 npm 시작하기](https://www.heropy.dev/p/bVoDlS)

### TypeScript

**정의** · TypeScript는 JavaScript에 타입 문법을 더한 언어입니다. 타입은 값의 종류나 모양을 나타냅니다. 예를 들어 제목에 `string` 타입을 붙이면 숫자를 넣는 실수를 실행 전에 찾을 수 있습니다.

**한눈에 보는 실행 흐름**

`.ts` 작성 → `tsc`로 타입 검사·변환 → `.js`를 브라우저나 Node.js에서 실행

이 프로젝트에서는 `npm run typecheck`로 검사만 하고, `npm run build`로 검사와 변환을 함께 합니다.

**학습 순서** · 값과 함수의 타입 → 여러 경우를 표현하는 타입 → 타입 재사용.

| 자주 쓰는 문법                     | 짧은 예                                                        | 언제 쓰나요?                                                                                                |
| ---------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 기본 타입과 타입 추론              | `const count = 3`, `names: string[]`                           | 초기값으로 타입을 알 수 있으면 추론에 맡기고, 필요한 곳에 배열이나 변수의 타입을 적습니다.                  |
| 함수의 매개변수와 반환 타입        | `function length(text: string): number { return text.length }` | 함수에 어떤 값을 넣고 어떤 결과를 받는지 드러냅니다.                                                        |
| `type`, `interface`, 선택 속성 `?` | `interface User { name: string, email?: string }`              | 객체의 모양에 이름을 붙이고, 생략할 수 있는 필드를 표시합니다. `type`으로도 객체에 이름을 붙일 수 있습니다. |
| 유니언과 타입 좁히기               | `id: string \| number`, `typeof id === 'string'`               | 여러 타입을 허용하고, 조건문 안에서 확인된 타입의 기능을 사용합니다.                                        |
| 제네릭 `<T>`                       | `type Page<T> = { items: T[] }`                                | 같은 구조를 `Page<Post>`, `Page<User>`처럼 여러 데이터에 재사용합니다.                                      |
| 유틸리티 타입                      | `Pick<Post, 'id' \| 'title'>`, `Partial<PostInput>`            | 기존 타입에서 필요한 필드만 고르거나 필드를 모두 선택 속성으로 바꿉니다.                                    |

**실무에서 써보기**

- **화면 상태 표현** · `'loading' \| 'success' \| 'error'`처럼 리터럴 유니언으로 가능한 상태를 정하고, 상태에 따라 로딩·결과·오류 메시지를 표시합니다.
- **외부 데이터 검사** · API에서 받은 값은 `unknown`으로 다루고 `typeof`나 `in`으로 확인합니다. 타입을 붙이는 것만으로는 도착한 JSON의 형태가 검증되지 않습니다.
- **타입 공유** · 여러 파일에서 쓰는 타입은 한곳에 두고 `import type`으로 가져옵니다. 이 게시판에서는 화면과 서버가 [model.ts](../src/domain/posts/model.ts)의 타입을 공유합니다.

**실습** · `src/domain/posts/model.ts`에 `const example: PostInput = { title: 123, content: '본문' }`을 추가해 `npm run typecheck`를 실행하세요. 제목을 문자열로 바꿔 통과하는지 확인하고 실습 줄을 지웁니다. [HEROPY · 한눈에 보는 타입스크립트](https://www.heropy.dev/p/WhqSC8)

### npm과 설정 파일

**개념** · npm은 프로젝트가 필요한 도구를 설치하고 등록된 명령을 실행합니다. `npm start`는 TypeScript를 JavaScript로 빌드한 뒤 Node.js로 서버를 켭니다.

| v2에서 추가한 파일                        | 역할                                                         |
| ----------------------------------------- | ------------------------------------------------------------ |
| [package.json](../package.json)           | 필요한 패키지와 `start`, `build`, `test` 명령 정의           |
| [package-lock.json](../package-lock.json) | `npm ci`가 재현할 설치 버전 기록                             |
| [tsconfig.json](../tsconfig.json)         | 검사 규칙과 소스·출력 위치 지정                              |
| [.gitignore](../.gitignore)               | 설치 폴더 `node_modules/`와 빌드 결과 `dist/`를 Git에서 제외 |

**학습 순서** · `npm ci`로 설치 → `npm run build`로 변환 → `dist/server.js`를 Node.js가 실행하는 흐름 확인.

**실습** · v2나 v3에서 `npm run build`를 실행하면 `src/server.ts`가 `dist/server.js`로 변환됩니다. v4에서는 `npm run build`가 만든 Next.js 빌드 결과를 `.next/`에서 확인할 수 있습니다.

### React와 Vite

**정의** · React는 화면을 작은 단위인 컴포넌트로 만드는 라이브러리입니다. Vite는 개발 중 화면을 브라우저에 제공하고, 배포하거나 실행할 JavaScript·CSS를 빌드하는 도구입니다. [React 빠른 시작](https://react.dev/learn) · [Vite 가이드](https://vite.dev/guide/)

**한눈에 보는 실행 흐름**

> 폼 입력 → `useState` 갱신 → 저장 버튼 → `fetch()` → Vite가 Node.js API로 전달 → JSON 응답 → React 화면 갱신

위 흐름은 개발 모드입니다. `npm start`에서는 Node.js가 화면과 API를 함께 제공하므로 브라우저 요청이 바로 Node.js에 도착합니다.

#### 컴포넌트와 JSX

**컴포넌트(Component)**는 화면을 구성하는 단위입니다. 글쓰기 폼 하나도 컴포넌트이고, 그 폼과 목록을 담는 게시판 전체도 컴포넌트입니다. 이 프로젝트에서는 컴포넌트를 함수로 만들고, `<PostForm />`처럼 대문자로 시작하는 이름으로 배치합니다.

**JSX**는 React 화면을 작성할 때 자주 쓰는, HTML과 닮은 JavaScript 확장 문법입니다. 이 게시판에서는 TypeScript와 JSX를 함께 쓰므로 `.tsx` 파일에 작성합니다.

> 개발자가 JSX 작성 → Vite가 JavaScript로 변환 → 브라우저가 실행 → React가 화면에 반영

```tsx
function PostTitle({ title }: { title: string }) {
  return <h2>{title}</h2>
}

function PostDetail() {
  return <PostTitle title="첫 게시글" />
}
```

`PostTitle`은 제목을 보여주는 컴포넌트입니다. `<PostTitle title="첫 게시글" />`에서 건넨 `title`을 받아, JSX의 `{title}` 자리에 표시합니다. [HEROPY · React 핵심 패턴](https://www.heropy.dev/p/OidQSe) · [React 핵심 패턴 with TS](https://www.heropy.dev/p/QduRma) · [React · JSX 작성하기](https://react.dev/learn/writing-markup-with-jsx)

#### Hook과 상태

**Hook(훅)**은 컴포넌트가 React 기능을 쓰기 위해 호출하는 함수입니다. 예를 들어 `useState`를 쓰면 React가 입력값을 기억하고, 값이 바뀌었을 때 화면을 다시 계산합니다.

| 게시판에서 사용하는 Hook | 언제 쓰나요? |
| --- | --- |
| `useState` | 화면에 보여 줄 값을 기억할 때. 폼의 제목과 본문을 저장합니다. |
| `useEffect` | 화면에 표시된 조건에 맞춰 API나 브라우저 기능과 연결할 때. 목록 화면이 처음 나타나거나 다시 불러올 때 요청을 보냅니다. |
| `useRef` | 실제 HTML 요소를 직접 다루거나 화면에 표시할 필요 없는 값을 보관할 때. `Dialog`에서 실제 `<dialog>`를 찾고 `showModal()`을 호출합니다. |

`const [title, setTitle] = useState('')`에서 `title`은 현재 값이고, `setTitle()`은 다음 화면에 반영할 값을 정합니다. `useEffect`의 `[listVersion]`은 처음 화면이 나타난 뒤와 그 값이 바뀐 뒤에 목록을 불러오라는 뜻입니다. 이전 요청은 효과가 다시 실행되기 전이나 화면에서 사라질 때 취소합니다. 저장 버튼처럼 사용자 동작과 바로 연결되는 요청은 `onSubmit` 같은 이벤트 함수에 둡니다. [React · Effect가 필요 없는 경우](https://react.dev/learn/you-might-not-need-an-effect)

| 다른 React 코드에서 자주 만나는 Hook | 언제 쓰나요? |
| --- | --- |
| `useContext` | 테마나 언어처럼 여러 하위 컴포넌트가 사용하는 값을 읽을 때. |
| `useReducer` | 여러 동작에 따른 상태 변경 규칙을 함수 하나에 모을 때. |
| `useMemo` / `useCallback` | 최적화가 필요할 때. 각각 계산 결과와 함수 자체를 의존성이 바뀔 때까지 재사용합니다. |
| 커스텀 Hook | 여러 컴포넌트에서 같은 로직을 사용할 때. 예를 들어 연결 상태를 읽는 로직을 `useOnlineStatus`로 묶습니다. |

일반적인 Hook은 컴포넌트나 커스텀 Hook의 함수 본문에서 호출합니다. React가 매번 같은 순서로 호출을 추적할 수 있도록 조건문이나 반복문 밖에 둡니다. [React · 내장 Hook](https://react.dev/reference/react/hooks) · [Hook 규칙](https://react.dev/reference/rules/rules-of-hooks) · [HEROPY · React Hooks 핵심 정리](https://www.heropy.dev/p/revOrg)

#### 자주 쓰는 용어와 패턴

| 용어 | 코드에서 읽는 법 |
| --- | --- |
| `props` | 부모가 자식에게 건네는 값. `<PostTitle title="첫 게시글" />`에서 `title`이 prop입니다. `onSave`처럼 실행할 함수도 건넬 수 있습니다. |
| 렌더링 | React가 컴포넌트를 호출해 무엇을 표시할지 계산하는 과정입니다. 그다음 필요한 변경을 실제 화면에 반영합니다. |
| 제어 입력 | `value={title}`로 상태를 입력창에 보여주고, `onChange`로 입력값을 다시 상태에 담습니다. |
| 조건부 표시 | `listError && <button>다시 불러오기</button>`은 오류가 있을 때 버튼을 표시합니다. |
| 목록과 `key` | `map()`으로 글마다 화면 요소를 만들고, `key={post.id}`로 목록 안에서 각 글을 구분합니다. |
| `children`과 Fragment | `<Dialog>내용</Dialog>`의 내용은 `children`으로 전달됩니다. `<>...</>`는 여러 요소를 추가 HTML 태그 없이 묶습니다. |

**학습 순서** · 컴포넌트와 JSX → `props` → 입력 이벤트와 `useState` → API 연결과 `useEffect`. [React 빠른 시작](https://react.dev/learn) · [HEROPY · Vite로 React 시작하기](https://www.heropy.dev/p/6iFzkB)

**질문 · `@/App`은 어떤 파일인가요?** `@/`는 이 프로젝트의 `src/`를 가리키는 경로 별칭입니다. v3의 TypeScript는 `tsconfig.json`의 `paths`에서 경로를 찾고, Vite는 [v3의 vite.config.ts](https://github.com/shoon0615/test_project/blob/ad93a3c5/side/board/vite.config.ts)의 별칭으로 `@/App`을 `src/App.tsx`에 연결합니다. Node.js 서버의 `@/post`는 타입 전용 가져오기이므로 실행할 JavaScript에는 남지 않습니다.

**왜 CRA 대신 Vite인가요?** React 팀은 2025년 2월 새 프로젝트에서 Create React App(CRA) 사용을 권장하지 않는다고 발표했습니다. CRA는 예전 프로젝트를 읽을 때 참고하고, 이번에는 React 팀이 전환 대상으로 안내한 빌드 도구 중 Vite를 사용합니다. [React 팀의 CRA 공식 안내](https://react.dev/blog/2025/02/14/sunsetting-create-react-app)

**실습** · 글을 하나 저장하고 개발자 도구의 **Network** 탭에서 `POST /api/posts`를 확인합니다. 그다음 현재 [post-form.tsx](../src/features/posts/components/post-form.tsx)에서 입력을 관리하는 `useForm`·`register`와 저장에 성공했을 때 부모에게 알리는 `onSave`를 찾아보세요. v3의 입력 상태 관리는 이후 React Hook Form으로 전환했습니다.

### Next.js

**정의** · Next.js는 React로 웹 앱을 만들 때 화면 주소, 서버에서 화면을 만드는 방법, HTTP API 등을 함께 제공하는 프레임워크입니다. App Router에서는 `app/` 안의 폴더와 파일 이름으로 주소를 정합니다. [Next.js · Pages와 Layouts](https://nextjs.org/docs/app/getting-started/layouts-and-pages)

**한눈에 보는 실행 흐름**

> 주소 열기 → `page.tsx` → 서버에서 글 읽기 → 브라우저에 화면 표시
>
> 저장 버튼 → `fetch()` → `route.ts` → 입력 검사·저장 → JSON 응답 → 상세 주소로 이동

| 파일 | 이 게시판에서 하는 일 |
| --- | --- |
| [layout.tsx](../src/app/layout.tsx) | 모든 페이지에 공통으로 적용할 HTML 틀과 CSS를 설정합니다. |
| [page.tsx](../src/app/%28board%29/page.tsx) | `/`에서 글 목록을 보여줍니다. |
| [posts/[id]/page.tsx](../src/app/posts/%5Bid%5D/page.tsx) | `/posts/{id}`의 ID를 `params`에서 꺼내 상세 글을 보여줍니다. |
| [api/posts/route.ts](../src/app/api/posts/route.ts) | `GET`으로 목록을 반환하고, `POST`로 글을 작성합니다. |
| [post-form.tsx](../src/features/posts/components/post-form.tsx) | `'use client'`로 표시한 폼입니다. 입력 상태와 저장 이벤트를 처리합니다. |

**서버와 클라이언트 컴포넌트** · 목록과 상세 페이지는 서버에서 글을 읽습니다. 입력 상태나 버튼 클릭은 클라이언트 컴포넌트가 브라우저에서 처리합니다. 상세 페이지처럼 없는 글을 만났을 때는 `notFound()`로 404 화면을 표시합니다. [Next.js · 서버와 클라이언트 컴포넌트](https://nextjs.org/docs/app/getting-started/server-and-client-components)

**실습** · 글을 쓰고 새 탭에서 상세 주소를 열어 보세요. 같은 ID로 `/api/posts/{id}`도 열면, 화면에 보인 제목·본문이 JSON으로 응답되는 것을 확인할 수 있습니다. [Next.js · Route Handler](https://nextjs.org/docs/app/api-reference/file-conventions/route)

---

### json-server

**정의** · JSON 파일을 읽고 써서 개발용 REST API를 제공하는 서버입니다. `db.json`에 `posts` 배열을 두면 `/posts`에서 목록을 조회하거나 새 글을 저장할 수 있습니다. [JSON Server 0.17.4 공식 문서](https://github.com/typicode/json-server/tree/v0.17.4)

> 화면 조회 → Next.js 페이지 → json-server의 `/posts` → 저장된 글
>
> 글 저장 → Next.js의 `POST /api/posts` → 입력 검사·ID와 작성일 생성 → json-server의 `POST /posts` → `db.json`

| 코드 | 게시판에서 하는 일 |
| --- | --- |
| `await fetch(...)` | Next.js에서 json-server로 보낸 HTTP 요청의 응답을 기다립니다. |
| `cache: 'no-store'` | 조회할 때 캐시를 사용하지 않아 저장 직후 최신 글을 읽습니다. |
| `PATCH /posts/{id}` | 제목과 본문만 바꾸고 기존 ID와 작성일은 유지합니다. 브라우저는 기존대로 Next.js에 `PUT /api/posts/{id}`를 보냅니다. |

**실습** · 두 서버를 실행해 글을 저장한 뒤 `db.json`에서 글을 찾아보세요. 두 서버를 종료했다가 다시 켜고 같은 상세 주소를 열면 같은 글을 확인할 수 있습니다.

---

### React Hook Form과 Zod

**정의** · React Hook Form은 폼의 입력과 제출 상태를 관리하는 React 라이브러리입니다. Zod는 실행 중에 값의 타입과 조건을 검사하는 라이브러리입니다.

> 제목·본문 입력 → `handleSubmit` → `zodResolver`로 검증 → 오류 표시 또는 API 요청 → 서버에서 `safeParse`로 검증 → 저장

| 코드 | 게시판에서 하는 일 |
| --- | --- |
| `register('title')` | 제목 입력란을 폼에 연결합니다. |
| `defaultValues` | 글쓰기에서는 빈 값, 수정에서는 기존 글을 초기값으로 설정합니다. |
| `formState.errors` | 필드 아래에 입력 오류를 표시합니다. |
| `formState.isSubmitting` | 요청이 끝날 때까지 저장 버튼을 비활성화합니다. |
| `setError('root.server', ...)` | API 저장 오류를 폼에 표시합니다. 입력값은 유지되어 다시 제출할 수 있습니다. |
| `trim().min(1).max(...)` | 앞뒤 공백을 제거하고 제목은 1~100자, 본문은 1~5,000자인지 검사합니다. |

**실습** · 글쓰기에서 제목에 공백만 입력하고 저장을 누른 뒤 제목 옆의 메시지를 확인하세요. 제목과 본문을 입력해 저장한 후 수정 폼을 열면 저장된 값이 `defaultValues`로 채워집니다. [React Hook Form 공식 문서](https://react-hook-form.com/docs/useform), [Zod 공식 문서](https://zod.dev/)

---

### Tailwind CSS와 shadcn/ui

**정의** · Tailwind CSS는 `flex`, `gap-3`, `text-sm` 같은 유틸리티 클래스로 스타일을 구성합니다. shadcn/ui는 프로젝트에 소스로 추가해 사용하는 공통 컴포넌트 모음입니다.

> `globals.css`에서 색상 정의 → Tailwind 유틸리티에 연결 → 공통 컴포넌트 → 게시판 화면

| 코드 | 게시판에서 하는 일 |
| --- | --- |
| `@theme inline` | 색상 변수를 `bg-primary`, `text-destructive` 같은 유틸리티에 연결합니다. |
| `Button variant="outline"` | 목록·수정·취소처럼 보조 동작에 테두리 버튼을 사용합니다. |
| `Input`, `Textarea`, `Label` | 글쓰기·수정의 입력란과 라벨을 구성하고 React Hook Form에 연결합니다. |
| `DialogTrigger asChild` | 글쓰기·수정 버튼을 다이얼로그의 트리거로 쓰고, 닫힐 때 포커스를 돌려줍니다. |

**실습** · `globals.css`의 `--primary` 색상을 바꾸면 글쓰기와 저장 버튼에 같이 반영됩니다. 이후 색상을 되돌리고 키보드로 다이얼로그를 열어 보세요. [Tailwind CSS 설치 가이드](https://tailwindcss.com/docs/installation/framework-guides/nextjs), [shadcn/ui 설치 가이드](https://ui.shadcn.com/docs/installation/next)

---

### 검색과 페이징

**정의** · 검색은 제목에 검색어가 포함된 글을 고르고, 페이징은 그 결과에서 현재 페이지 분량을 가져오는 방식입니다.

> 검색 제출 → `/?q=react` → Next.js의 `searchParams` → 제목 필터 → 최신순 정렬 → 한 페이지에 5개 표시

- 페이지 이동 링크는 검색어를 유지합니다. 새로 검색하면 1페이지로 이동합니다. 잘못된 페이지 번호는 1페이지로, 마지막 페이지를 넘는 번호는 마지막 페이지로 보정합니다.
- shadcn/ui `Pagination`을 사용해 처음·이전·번호·다음·마지막을 표시합니다. 페이지가 많으면 현재 페이지 주변과 양쪽 끝을 남기고 생략 구간을 점으로 표시합니다. 글을 저장하면 최신 글을 볼 수 있도록 검색 조건을 초기화하고 목록 1페이지로 돌아옵니다.
- 검색 입력란을 목록 위에 모으고 결과와 페이지 이동을 같은 영역에 배치했습니다. 컴포넌트와 색상 선택에는 Create, 검색·목록 배치에는 Blocks를 참고했습니다. [shadcn/ui Create](https://ui.shadcn.com/create), [shadcn/ui Blocks](https://ui.shadcn.com/blocks), [Pagination](https://ui.shadcn.com/docs/components/radix/pagination)
- `GET /api/posts`는 배열로 응답합니다. `q` 또는 `page`를 주면 화면과 같은 조회 로직을 사용해 `posts`, `page`, `pageSize`, `totalPosts`, `totalPages`를 반환합니다. 결과가 없으면 `page`는 1이고 `totalPages`는 0입니다.
- json-server에서 게시글을 불러와 Next.js에서 검색·페이징합니다. 실제 DB로 이전할 때는 필터링과 정렬, 페이지 조회를 DB 쿼리로 옮기는 것을 검토합니다.

**실습** · 같은 단어가 들어간 제목을 6개 이상 만든 뒤 해당 단어를 검색하고 **다음**을 누릅니다. 새 탭에서 그 주소를 열면 같은 결과가 나옵니다. [Next.js 검색·페이징 공식 가이드](https://nextjs.org/learn/dashboard-app/adding-search-and-pagination)

---

### 회원과 권한

**정의** · 인증은 요청을 보낸 사람이 누구인지 확인하는 과정입니다. 인가는 그 사람이 특정 게시글을 작성하거나 수정·삭제할 수 있는지 판단하는 과정입니다.

> 로그인 → 서버에서 세션 발급 → 브라우저가 쿠키 전송 → 서버가 회원 ID를 확인 → 게시글 작성자와 비교

- **비회원**은 게시글 목록과 상세를 읽을 수 있습니다. 글을 쓰려면 로그인해야 합니다.
- **회원**은 자기 글만 수정·삭제할 수 있습니다. Next.js API도 요청마다 세션과 작성자를 확인합니다.
- **기존 글**은 `작성자 미지정`으로 표시하며 공개 조회를 유지합니다. 일반 회원은 수정·삭제할 수 없습니다.

- **입력과 저장** · 회원가입 폼은 React Hook Form과 Zod를 사용합니다. 로그인 아이디는 대소문자를 구분하지 않으며, 글에는 가입 시 입력한 표시 이름을 보여 줍니다. 비밀번호는 salt를 붙여 scrypt로 해시하고, 회원과 세션은 로컬 `.board-auth/`에 저장합니다. [OWASP 비밀번호 저장 가이드](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- **세션** · 브라우저는 HTTP-only 쿠키에 세션 토큰을 보관합니다. 세션은 7일 후 만료되고, 로그아웃하면 서버의 세션도 폐기합니다. [Next.js 인증 가이드](https://nextjs.org/docs/app/guides/authentication)
- **서버 권한 검사** · 작성자 ID는 세션에서 읽습니다. 글 수정·삭제 요청마다 서버가 작성자를 확인하며, 세션이 없으면 `401`, 로그인했지만 해당 글의 작성자가 아니면 `403`을 응답합니다. [OWASP 권한 검사 가이드](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)

**실습** · 회원으로 글을 쓴 뒤 시크릿 창에서 같은 주소를 엽니다. 글은 읽을 수 있고, 작성자 계정에서만 수정·삭제 버튼이 나타납니다.

---

## 다음 계획

- **실제 서비스 전환** · 현재 회원·세션 파일과 json-server는 로컬 학습용입니다. 배포 단계에서 실제 DB와 운영용 인증을 선택하고 로그인 시도 제한, 계정 복구, 세션 정리를 검토합니다.
- **공개 프로필과 탈퇴** · 탈퇴 이후 글을 유지할지, 작성자 표시와 개인정보를 어떻게 처리할지 정합니다.
- **운영 기록** · BO에서 게시글을 숨기거나 삭제하는 기능을 추가할 때는 조치한 운영자, 시간, 대상과 사유를 남길지 정합니다.
