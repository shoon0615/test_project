# 게시판

누구나 글을 읽고 회원은 글을 작성·수정·삭제할 수 있는 사용자용(FO) 게시판과 개발용 관리자(BO) 목록입니다.

## 목차

- [한눈에 보기](#한눈에-보기)
- [바로 실행](#바로-실행)
- [변경 내용](#변경-내용)
- [학습 로드맵](#학습-로드맵)

## 한눈에 보기

### ⚙️ 기술 스택

- **IDE** · VS Code (Visual Studio Code)
- **Node.js** · 22.23.5 (검증 환경)
- **Framework** · Next.js 16.4.6 (App Router)
- **Language** · TypeScript 5.8.3
- **CSS** · Tailwind CSS 4.3.5, `globals.css`의 테마 변수
- **Component** · React 19.3.1, shadcn/ui의 Radix UI 기반 공통 컴포넌트
- **폼** · React Hook Form 7.92.0으로 입력값, 제출 상태, 필드 오류 관리
- **검증** · Zod 4.6.7로 폼과 API의 검증 규칙 공유, @hookform/resolvers 7.0.9로 폼과 스키마 연동
- **관리자 조회** · TanStack Query의 서버 Hydration·조건별 캐시·의도 기반 prefetch, 개발 모드 Query Devtools
- **URL 상태** · nuqs의 공통 parser·serializer로 검색·필터·정렬·페이지와 브라우저 이력 관리
- **라우트 상태** · Next.js `loading.tsx`, `error.tsx`, `global-error.tsx`, 영역별 `not-found.tsx`와 Suspense
- **Package Manager** · npm
- **API** · Next.js Route Handler, JSON
- **Storage** · json-server 0.17.4와 `db.json`
- **회원·세션** · 로컬 서버 전용 `.board-auth/`, Node.js scrypt, HTTP-only 쿠키

json-server는 개발용 REST API를 제공하며 게시글을 `db.json`에 저장합니다. 같은 파일을 유지하면 서버를 재시작해도 글이 남습니다.

관리자는 `/admin`의 제목을 눌러 상세 화면에서 사유를 입력하고 게시글을 숨김·복구할 수 있습니다. 목록의 공개 상태 필터와 상세 운영 기록을 제공하며, 숨긴 글은 작성자를 포함한 FO 화면·공개 API에서 조회·수정·삭제할 수 없습니다. 이름 없는 기존 관리자 세션은 운영 변경 전에 재로그인이 필요합니다. 저장 정책·제약과 검증 기록은 [학습 노트](docs/notes.md#관리자-게시글-숨김복구)에 정리합니다.

### 폴더 구조

```text
side/board/
├── src/
│   ├── app/                         # Next.js 화면과 URL
│   │   ├── layout.tsx                # 공통 화면 틀
│   │   ├── globals.css               # 공통 스타일
│   │   ├── (board)/                  # / — 목록·로딩·_components 화면 조합
│   │   ├── admin/                    # 관리자 로그인·오류·404·공급자·테마
│   │   │   └── (protected)/          # 서버 인증 후 렌더링하는 관리자 화면
│   │   │       ├── (list)/           # /admin — 목록·로딩·Suspense
│   │   │       └── posts/[id]/       # /admin/posts/{id} — 관리자 상세
│   │   ├── posts/
│   │   │   └── [id]/page.tsx           # /posts/{id} — 게시글 상세
│   │   └── api/posts/
│   │       ├── route.ts              # /api/posts — 목록·작성
│   │       └── [id]/route.ts           # /api/posts/{id} — 상세·수정·삭제
│   ├── common/                      # 게시판에 독립적인 재사용 코드
│   │   ├── components/              # ui·form·table·feedback·navigation·providers
│   │   ├── lib/                     # HTTP 클라이언트·QueryClient·유틸리티
│   │   └── server/                  # JSON 요청·응답·요청 출처 검사
│   ├── config/                      # 화면/API 경로·서버 환경 검증
│   ├── domain/                      # FO·BO가 공유하는 업무 코드
│   │   ├── posts/                   # 게시글 계약·작성자 정책·서버 저장소
│   │   └── auth/                    # 회원 계약·독립 회원/관리자 세션
│   └── features/
│       ├── posts/                   # FO 컴포넌트·작업별 API·요청 권한 검사
│       ├── auth/                    # 회원 폼·로그인/가입/로그아웃 API
│       └── admin-posts/             # BO 열·조건·조회 옵션·훅·서버 조회
├── db.json                         # 게시글 저장 파일
├── components.json                 # shadcn/ui 컴포넌트 추가 설정
├── postcss.config.mjs               # Tailwind CSS 빌드 설정
├── docs/notes.md                    # 버전별 작업 기록과 학습 노트
├── server.test.mjs                  # 화면과 API 통합 테스트
├── tests/                          # Playwright 브라우저·URL·캐시 회귀 검증
├── eslint.config.mjs               # Next.js·TypeScript·의존 방향·순환 참조 검사
├── package.json                     # 의존성과 실행 명령
└── tsconfig.json                    # TypeScript 설정과 @/ 경로 별칭
```

괄호 폴더는 URL에 나타나지 않는 라우트 그룹입니다. 관리자 `(protected)/layout.tsx`가 인증을 확인한 뒤 `provider.tsx`에서 MUI·nuqs·Query 공급자를 조합합니다. QueryClient는 서버 요청별로 생성하며 브라우저에서는 보호 레이아웃이 유지되는 동안 재사용합니다. 목록의 서버 조회 결과를 Hydration으로 넘기고 이후 조건 변경은 URL과 Query 캐시로 처리합니다. 자세한 흐름과 라이브러리 선택 이유는 [학습 노트](docs/notes.md#공급자와-공통-모듈-분리)에 기록했습니다.

### 리팩토링 검증

**화면 디자인 개선** · FO의 카드형 로그인·회원가입과 읽기 중심 상세, BO의 반응형 내비게이션·분할 로그인·본문/운영 카드·처리 이력, 영역별 404·오류·로딩·빈 결과를 정리했습니다. shadcn과 Minimals 데모 및 공식 문서를 참고하되 유료 소스·이미지나 미구현 기능을 복사하지 않았습니다. [설계 근거와 검증 기록](docs/notes.md#fobo-화면-디자인-개선)

**2차 리팩토링 요약 · 2026-12-02** · Bulletproof React를 다시 분석해 공통 `Form`·HTML 필드·MUI 표, 작업별 API, 경로 생성·서버 환경 검증, ESLint 의존 경계를 적용했습니다. FO·BO 공유 모델·저장소·세션은 `domain`, 화면 조합은 `app`, 업무에 독립적인 부품은 `common`에 둡니다. API와 저장소의 응답은 Zod로 검증하고 기존 FO 서버 렌더링·BO Query/nuqs·인증·로딩/404 정책은 유지합니다. [전후 비교와 적용 근거](docs/notes.md#2026-12-02--2차-리팩토링--bulletproof-react-벤치마킹)

2차 검증은 Webpack 운영 빌드, 타입·ESLint 검사, HTTP 테스트 3개와 Playwright 13개를 모두 통과했습니다. 새 검증에는 잘못된 환경·응답 계약, 모듈 경계, 공통 폼의 라벨/오류 연결·동시 제출 차단·저장 실패 복구를 포함합니다. 변경 파일의 Prettier와 문서 링크도 확인했습니다. 개발 서버를 재시작한 뒤 실제 FO 목록과 관리자 로그인·검색·새로고침·로그아웃에서도 hydration/MUI 오류가 없음을 확인했습니다. 사용자 요청에 따라 2차 리팩토링으로 커밋하며 원격 반영 상태는 Git 기록으로 확인합니다. 이번 단계의 bkit 절차 누락과 이후 근거 중심 작업 기준도 [학습 노트](docs/notes.md#2026-12-02--2차-리팩토링--bulletproof-react-벤치마킹)에 명시했습니다.

**1차 리팩토링 요약** · 경로 연결(`app`), 업무별 기능(`features`), 공통 코드(`common`)를 분리했습니다. 관리자 공급자와 검색·표·페이징·조회 로직을 모듈화하고, nuqs URL 관리·서버 Hydration·의도 기반 prefetch·로딩/오류/404·폼 지연 로딩을 적용했습니다. 구조의 재사용성과 데이터 흐름을 정리한 작업이며, 별도 공통 서버·CDN 배포나 성능 개선 수치 측정은 후속 범위입니다. [전후 비교와 커밋 범위](docs/notes.md#2026-12-01--1차-리팩토링-요약)

리팩토링 구현과 회귀 검증을 완료했습니다. 타입 검사, Webpack 운영 빌드, HTTP 통합 테스트 3개와 Playwright 테스트 8개(운영 브라우저 5개·개발 모드 1개·URL/캐시 2개)가 통과했습니다. FO 회원가입·로그인·작성·수정·삭제, BO 검색·정렬·필터·URL 복원, Hydration·prefetch·오류 복구·영역별 404를 확인했습니다. MUI 사용자 정의 링크의 `nativeButton={false}` 설정과 키보드 이동도 검증했습니다. FO 목록은 `(board)/loading.tsx`가 자동 Suspense 경계를 생성합니다. 검증 범위와 후속 작업은 [인수인계](docs/handoff.md#리팩토링-완료와-후속-작업)에 기록했습니다.

```bash
npm run typecheck
npm run lint
npm run build
node --test server.test.mjs
npx playwright install --with-deps chromium
npm run test:browser
```

브라우저 테스트는 사전에 생성한 운영 빌드를 사용하고, 임시 저장소·계정·포트를 생성한 뒤 종료합니다. 실제 `db.json`에는 기록하지 않습니다. 이 실행 환경에서 Turbopack의 자식 프로세스 포트 바인딩이 제한될 경우 `npm run build -- --webpack`으로 검증할 수 있습니다. 브라우저 의존성 설치는 최초 한 번 필요합니다.

개발 모드 테스트는 별도 임시 소스에서 Turbopack을 실행해 nuqs·hydration·MUI 오류와 새로고침을 확인합니다. 장시간 실행한 개발 서버에서 adapter 오류와 HMR 연결 실패가 함께 발생하면 서버를 정상 종료한 뒤 같은 명령으로 다시 실행하고 브라우저를 새로고침합니다. 확인된 복구 과정은 [학습 노트](docs/notes.md#공급자와-공통-모듈-분리)에 기록했습니다.

### 버전별 기술 변화

| 버전                      | 화면                                                    | 서버                                    | 저장                      |
| ------------------------- | ------------------------------------------------------- | --------------------------------------- | ------------------------- |
| v1 · 기본 게시판          | HTML·CSS, JavaScript                                    | Node.js HTTP, JavaScript                | 메모리                    |
| v2 · TypeScript           | HTML·CSS, TypeScript                                    | Node.js HTTP, TypeScript                | 메모리                    |
| v3 · React + Vite         | React 19, Vite 8, TypeScript                            | Node.js HTTP, TypeScript                | 메모리                    |
| v4 · Next.js              | Next.js 16 App Router, React 19, TypeScript, CSS        | Next.js Route Handler                   | 메모리                    |
| v5 · json-server          | Next.js 16 App Router, React 19, TypeScript, CSS        | Next.js Route Handler, json-server      | `db.json`                 |
| v7.1 · 관리자 목록        | 읽기 전용 관리자 목록, bkit 개발 기록                   | 기존 게시글 조회                        | `db.json`                 |
| v7.2 · 관리자 UI          | MUI 표·검색창·번호형 페이징                             | 기존 게시글 조회                        | `db.json`                 |
| v7.3 · 관리자 조회 (현재) | 작성자 필터·열 정렬, React Hook Form·Zod·TanStack Query | 관리자 목록 조회 API                    | `db.json`                 |
| v6.1 · 폼 검증            | Next.js 16 App Router, React Hook Form, Zod             | Next.js Route Handler, Zod, json-server | `db.json`                 |
| v6.2 · 공통 UI            | shadcn/ui, Tailwind CSS, React Hook Form, Zod           | Next.js Route Handler, Zod, json-server | `db.json`                 |
| v6.3 · 검색·페이징        | 제목 검색, 게시글 페이지 이동                           | Next.js 서버 조회와 게시글 목록 API     | `db.json`                 |
| v6.4 · 회원·권한 (현재)   | 회원가입, 로그인, 로그아웃                              | 세션 확인과 게시글 소유권 검사          | `db.json`, `.board-auth/` |

## 바로 실행

Node.js 22.18 이상(22 계열) 또는 24 이상에서 저장소 루트를 기준으로 실행합니다. `npm run dev`는 concurrently로 json-server와 Next.js를 한 터미널에서 함께 실행합니다.

```bash
cd side/board
npm ci
npm run dev
```

[localhost:3000](http://localhost:3000)에서 **회원가입 → 글쓰기 → 저장 → 상세 → 수정**을 눌러 보세요. 가입과 동시에 로그인됩니다. 로그아웃하거나 다른 계정으로 로그인하면 같은 글을 읽을 수 있고 작성자에게만 수정·삭제 버튼이 보입니다.

글은 `db.json`에 기록됩니다. 회원 정보와 세션은 Next.js만 읽는 `.board-auth/`에 저장됩니다. 저장 위치는 서버의 `BOARD_AUTH_DIR`로 바꿀 수 있습니다. `Ctrl+C`를 누르면 두 개발 서버가 함께 종료됩니다.

관리자 화면은 사용자 회원가입과 별도의 로그인입니다. 개발 서버 실행 후 [관리자 목록](http://localhost:3000/admin)에 접속하면 로그인 화면으로 이동합니다. 개발용 기본 아이디는 `admin`, 비밀번호는 `admin1234`입니다. IP 제한은 아직 적용하지 않았습니다.

이 계정은 학습용입니다. 운영 빌드에는 기본 계정이 없으며 테스트할 때 서버 환경 변수 `BOARD_ADMIN_USER`와 `BOARD_ADMIN_PASSWORD`를 지정해야 합니다. 실제 운영에서는 별도의 인증·권한 관리와 IP 제한이 필요합니다.

- **Docker 개발 컨테이너**에서는 `npm run dev -- --hostname 0.0.0.0`으로 실행합니다. 원격 VS Code에서는 **Ports** 탭에서 3000번을 전달하고 **Open in Browser**를 누릅니다.
- **Next.js 포트**는 기본 3000이며 사용 중이면 `npm run dev -- --port 3002`로 바꿀 수 있습니다. Next.js가 호출하는 json-server 주소는 기본 `http://127.0.0.1:3001`이며, 외부에서 별도로 실행한 json-server를 사용하려면 Next.js의 서버 환경 변수 `JSON_SERVER_URL`을 지정합니다.
- **빌드한 결과 실행**은 `npm run build` 후 별도 터미널에서 `npm run dev:db`를 실행한 상태에서 `npm start`를 실행합니다. Docker에서는 `npm start -- --hostname 0.0.0.0`을 사용합니다.

## 변경 내용

| 날짜       | 버전   | 순번 | 내용                                                     |
| ---------- | ------ | ---- | -------------------------------------------------------- |
| 2026-11-26 | `v1`   | 1    | Node.js로 화면과 게시글 API를 제공                       |
| 2026-11-27 | `v2`   | 1    | 화면과 서버에 TypeScript 적용 및 게시글 타입 공유        |
| 2026-11-27 | `v2`   | 2    | npm으로 의존성 설치와 빌드·실행 명령 관리                |
| 2026-11-27 | `v3`   | 1    | 게시판 화면을 React 컴포넌트로 전환하고 Vite로 빌드      |
| 2026-11-27 | `v4`   | 1    | Next.js에서 목록·상세 URL과 게시글 API를 연결            |
| 2026-11-27 | `v5`   | 1    | json-server로 게시글을 파일에 저장                       |
| 2026-11-27 | `v6.1` | 1    | React Hook Form과 Zod로 글쓰기·수정 폼과 API 입력 검증   |
| 2026-11-27 | `v6.2` | 1    | Tailwind CSS 테마와 shadcn/ui 공통 컴포넌트 적용         |
| 2026-11-27 | `v6.3` | 1    | URL 기반 제목 검색과 5개 단위 페이징                     |
| 2026-11-27 | `v6.4` | 1    | 회원가입·로그인·로그아웃과 작성자 권한 적용              |
| 2026-11-28 | `v7.1` | 1    | bkit으로 개발 과정을 기록하고 읽기 전용 관리자 목록 추가 |
| 2026-11-28 | `v7.2` | 1    | 관리자 목록에 MUI와 번호형 페이징 적용                   |
| 2026-11-28 | `v7.3` | 1    | 작성자 필터·열 정렬과 조건별 조회 캐시 추가              |
| 2026-11-30 | `v7.4` | 1    | FO 병합과 관리자 화면·API의 서버 권한 검사               |

## 학습 로드맵

| 순서 | 읽을 곳                                                                  | 해볼 것                                                            |
| ---- | ------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| 1    | [v1 · Node.js와 HTTP](docs/notes.md#nodejs와-http)                       | 글을 저장하고 브라우저에서 HTTP 요청과 응답 확인                   |
| 2    | [v2 · TypeScript](docs/notes.md#typescript)                              | 제목에 숫자를 넣었을 때 타입 오류 확인                             |
| 3    | [v2 · npm과 설정 파일](docs/notes.md#npm과-설정-파일)                    | `npm start`가 빌드한 JavaScript의 위치 확인                        |
| 4    | [v3 · React와 Vite](docs/notes.md#react와-vite)                          | 입력 상태를 따라가고 글 저장 뒤 React 화면 갱신 확인               |
| 5    | [v4 · Next.js](docs/notes.md#nextjs)                                     | 상세 URL을 새 탭에서 열고 API 응답과 비교                          |
| 6    | [v5 · json-server](docs/notes.md#json-server)                            | 글을 저장하고 두 서버를 재시작한 뒤 같은 글 확인                   |
| 7    | [v6.1 · React Hook Form과 Zod](docs/notes.md#react-hook-form과-zod)      | 빈 폼을 제출해 필드별 오류를 보고, 글을 열어 수정 폼의 초기값 확인 |
| 8    | [v6.2 · Tailwind CSS와 shadcn/ui](docs/notes.md#tailwind-css와-shadcnui) | 키보드로 글쓰기 열기·닫기와 포커스 복귀 확인                       |
| 9    | [v6.3 · 검색과 페이징](docs/notes.md#검색과-페이징)                      | 제목 검색 후 URL로 결과 복원                                       |
| 10   | [v6.4 · 회원과 권한](docs/notes.md#회원과-권한)                          | 두 계정으로 같은 글을 열어 수정·삭제 권한 비교                     |

| 11 | [v7 · 관리자 목록 기록](docs/notes.md#버전별-작업-기록) | 관리자 목록에서 검색·작성자 필터·정렬과 페이지 이동 확인 |

다음 개발 단계의 제안은 **관리자 조회·운영 권한 세분화와 권한 기반 메뉴·버튼 연결**입니다. 아직 구현하지 않았으며 [근거와 후속 범위](docs/notes.md#게시글-운영화면-개선-커밋과-후속-작업)를 확인합니다.
