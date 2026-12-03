# 게시판

누구나 글을 읽고 회원은 글을 작성·수정·삭제할 수 있는 사용자용(FO) 게시판과 관리자(BO) 목록입니다.

**v10 · 기본 게시판 배포·운영** · [운영 게시판](https://side-board.vercel.app) · [진행 상태](docs/releases/v10-guide.md) · [운영·복구 안내](docs/releases/operations-guide.md)

협업 문서·CI·배포와 회원/게시글 브라우저 검증을 완료했습니다. 인증 제한·DB 상태 API도 운영에 반영했습니다. 관리자 전체 흐름도 운영에서 확인했습니다. main은 운영(squash merge), dev는 개발 통합(merge commit)으로 사용합니다. [v10 Release](https://github.com/shoon0615/test_project/releases/tag/board-v10.0.0)에서 출시 커밋과 검증 결과를 확인합니다. 기존 학습 기능 기준은 v9.9.2입니다. [게시판 Wiki](https://github.com/shoon0615/test_project/wiki/Board-Overview)

다음 단계는 **v11 · Spring Boot API 연결**, 이후는 **v12 · Docker PostgreSQL + NestJS API 연결**입니다. v11 작업 브랜치는 `feature/side-fo-api`를 사용할 예정이며 아직 구현에 착수하지 않았습니다. 버전별 작업은 README·notes와 GitHub Issues·Wiki에 병행 기록합니다. 당분간 목표는 API 연결 검증이며 커밋 시 dev·main 병합이나 배포는 진행하지 않습니다. [다음 context 인수인계](docs/handoff.md)에서 확정 사항과 시작 순서를 확인합니다.

## 목차

- [처음 온 개발자용 샘플](#처음-온-개발자용-샘플)
- [한눈에 보기](#한눈에-보기)
- [바로 실행](#바로-실행)
- [변경 내용](#변경-내용)
- [학습 로드맵](#학습-로드맵)

## 처음 온 개발자용 샘플

**v9.9.1** · [샘플 가이드](docs/temp/sample-guide.md)의 화면 → API → 테스트 순서로 읽어 보세요. 읽기 전용 목록 파일 2개와 테스트 파일 2개로 기존 구조를 보여 줍니다.

```bash
cd board/ui
npm run test:sample   # 단위 2개 + 화면 3개, DB·환경 변수 불필요
```

처음 받은 환경에서는 먼저 `npm ci`를 실행합니다. 테스트가 화면을 렌더링하며 별도 샘플 URL은 없습니다.

## 한눈에 보기

### ⚙️ 기술 스택

- **IDE** · VS Code (Visual Studio Code)
- **Node.js** · 22.23.5 (검증 환경)
- **지원 Node.js** · `^22.18.0 || ^24.0.0 || >=26.0.0` (`package.json`의 engines 기준)
- **Framework** · Next.js 16.4.6 (App Router)
- **Language** · TypeScript 5.9.3
- **CSS** · Tailwind CSS 4.3.5, `globals.css`의 테마 변수
- **Component** · React 19.3 계열, FO는 shadcn/ui·Radix UI, BO는 MUI 9.6.0
- **폼** · React Hook Form 7.92.0으로 입력값, 제출 상태, 필드 오류 관리
- **검증** · Zod 4.6.7로 폼과 API의 검증 규칙 공유, @hookform/resolvers 7.0.9로 폼과 스키마 연동
- **관리자 조회** · TanStack Query의 서버 Hydration·조건별 캐시·의도 기반 prefetch, 개발 모드 Query Devtools
- **URL 상태** · nuqs의 공통 parser·serializer로 검색·필터·정렬·페이지와 브라우저 이력 관리
- **라우트 상태** · Next.js `loading.tsx`, `error.tsx`, `global-error.tsx`, 영역별 `not-found.tsx`와 Suspense
- **Package Manager** · npm
- **API** · Next.js Route Handler, JSON
- **Storage** · Prisma 7.10.1 + PostgreSQL(Supabase), 개발용 json-server 0.17.4도 지원
- **회원·세션** · Node.js scrypt, HTTP-only 쿠키. PostgreSQL 또는 로컬 서버 전용 `.board-auth/`에 저장
- **테스트** · Vitest·RTL·MSW로 단위/화면 검사, Playwright로 브라우저 검사, Node.js 테스트로 HTTP·DB 통합 검사

서버의 `BOARD_STORAGE=postgres`는 Prisma로 PostgreSQL을 사용하고, `json` 또는 미설정이면 json-server와 `db.json`을 사용합니다. 저장소가 바뀌어도 브라우저의 `/api/posts` 주소는 같습니다. 샘플 테스트는 실제 저장소 대신 MSW 응답을 사용합니다.

Supabase는 PostgreSQL 호스팅에 사용하며, 회원·관리자 인증은 Next.js의 자체 세션 코드가 담당합니다. 주요 버전은 `package.json`, 실제 설치 버전은 `package-lock.json`에서 확인합니다.

관리자는 `/admin`의 제목을 눌러 상세 화면에서 사유를 입력하고 게시글을 숨김·복구할 수 있습니다. 목록의 공개 상태 필터와 상세 운영 기록을 제공하며, 숨긴 글은 작성자를 포함한 FO 화면·공개 API에서 조회·수정·삭제할 수 없습니다. 이름 없는 기존 관리자 세션은 운영 변경 전에 재로그인이 필요합니다. 저장 정책·제약과 검증 기록은 [학습 노트](docs/notes.md#관리자-게시글-숨김복구)에 정리합니다.

### 폴더 구조

프로젝트 루트는 `board/`입니다. 기존 FO·BO Next.js 앱은 `ui/`, 공통 문서는 `docs/`에 있으며, `api/spring-boot/`와 `api/nestjs/`는 이후 API 연결을 위한 자리입니다. 아래는 `ui/`의 상세 구조입니다.

주요 경로만 발췌했습니다. `src/generated/prisma`는 `npm ci`의 postinstall 또는 `npm run db:generate`로 생성되며 Git에서 제외됩니다.

```text
board/ui/
├── src/
│   ├── app/                              # URL·HTTP 진입점과 화면 조합
│   │   ├── (board)/                      # / — 목록·로딩·화면 조합
│   │   ├── login/                        # /login — 회원 로그인
│   │   ├── signup/                       # /signup — 회원가입
│   │   ├── posts/[id]/                   # /posts/{id} — 공개 상세
│   │   ├── admin/                        # 로그인·셸·공급자·테마·오류
│   │   │   └── (protected)/              # 인증 후 관리자 화면
│   │   │       ├── (list)/               # /admin — 목록·로딩
│   │   │       └── posts/[id]/            # /admin/posts/{id} — 운영 상세
│   │   └── api/
│   │       ├── health/route.ts            # 앱·운영 DB 상태 확인
│   │       ├── posts/                    # /api/posts 및 /api/posts/{id}
│   │       ├── auth/[action]/route.ts    # 회원 가입·로그인·로그아웃
│   │       ├── admin/session/route.ts    # 관리자 로그인·로그아웃
│   │       ├── admin/posts/route.ts      # 관리자 목록 조회
│   │       └── admin/posts/[id]/moderation/route.ts # 숨김·복구
│   ├── common/                           # 공통 UI·기술 기반 코드
│   │   ├── components/                   # ui·layout·form·table·feedback·navigation·providers
│   │   ├── lib/                          # HTTP·QueryClient·URL/메뉴 유틸리티
│   │   └── server/                       # JSON·요청 출처 검사·Prisma Client 생성/재사용
│   ├── config/                           # 경로·메뉴 설정·환경 검증/서버 설정
│   ├── domain/                           # 공유 업무 계약·정책·서버 저장소/세션
│   │   ├── posts/                        # 게시글 계약·소유권·공개/운영 저장소
│   │   ├── auth/                         # 회원 계약·세션·DB 저장·공동 인증 요청 제한
│   │   ├── import/server/                # 기존 파일 데이터 검증·DB 이관
│   │   └── database.ts                   # 설정에 따른 저장 모드·공유 DB 연결 조합
│   ├── generated/prisma/                 # 자동 생성된 Prisma Client
│   └── features/
│       ├── posts/                        # FO 폼·작업 API·HTTP 입력/권한 어댑터
│       ├── auth/                         # 회원 폼·요청 API·관리자 인증 오류 경계
│       ├── admin-posts/                  # BO 목록·운영 폼·URL 조건·Query·서버 조회
│       └── sample-posts/                 # 학습용 읽기 전용 목록·API
├── prisma/                               # schema·migration·DB 역할 권한 SQL
├── scripts/                              # DB 점검·이관·운영 브라우저 검증·격리 DB/복원 검사
├── tests/
│   ├── unit/                             # Vitest: 작은 업무 규칙
│   ├── component/                        # Vitest + RTL + MSW: 화면 동작
│   └── support/                          # MSW·DOM·캐시의 테스트 준비/정리
├── db.json                               # JSON 모드의 게시글 저장 파일
├── .env.example                          # 로컬 환경 변수 설정 예시
├── prisma.config.ts                      # Prisma CLI 환경·migration 연결 설정
├── server.test.mjs                       # Node.js: 화면·HTTP 통합 검사
├── vitest.config.ts                      # 단위/화면 테스트 환경·@/ 경로
├── playwright.config.ts                  # tests/*.spec.ts의 브라우저/계약 검사
├── eslint.config.mjs                     # 의존 방향·순환 참조·직접 서버 import 검사
├── package.json                          # 의존성·Node 요건·실행 명령
├── tsconfig.test.json                    # 테스트 TypeScript 검사
└── tsconfig.json                         # 애플리케이션 TypeScript·@/ 경로
```

`tests/` 바로 아래의 `*.spec.ts`는 Playwright, `*.integration.ts`는 Node.js 기반 DB 통합 검사입니다. 폴더 이름이 같아도 `features/*/api`는 **브라우저의 요청 함수**, `app/api`는 **서버의 URL 처리 함수**입니다.

### 각 폴더에는 무엇을 넣나요?

| 위치       | 맡는 역할                                   | 현재 예시                                             |
| ---------- | ------------------------------------------- | ----------------------------------------------------- |
| `app`      | URL·페이지 조합·HTTP 진입점·공급자 배치     | 보호 layout, API route                                |
| `features` | 특정 화면/사용자 작업의 UI와 흐름           | 관리자 검색·Query, 게시글 폼, 회원가입 요청           |
| `domain`   | 여러 화면이 공유하는 업무 계약·정책·저장    | 게시글 schema·소유권·저장소, 회원/관리자 세션         |
| `common`   | 기능명이 없어도 설명할 수 있는 UI·기술 도구 | Form·DataTable·QueryBoundary·JSON 검사·DB Client 생성 |
| `config`   | 애플리케이션의 설정값·설정 해석             | paths·메뉴 목록·환경 schema·서버 설정                 |

의존 방향은 `app → features/domain/common/config`, `features → domain/common/config`, `domain → common/config`입니다. 서로 다른 feature는 직접 import하지 않고 공유 업무 코드를 `domain`에 둡니다. `common`과 `config`는 상위 업무 계층을 import하지 않습니다. ESLint로 이 규칙과 순환 참조를 검사합니다.

이 프로젝트의 `domain`은 **순수 모델만 두는 계층이 아니라 저장소·세션 구현도 포함하는 실용적인 구성**입니다. `common/server/database.ts` 역시 생성 Prisma Client를 사용하는 프로젝트 내부 기반 코드라서, 다른 앱으로 파일 하나만 복사하는 범용 DB 모듈은 아닙니다. 설정 선택은 `domain/database.ts`, 연결 생성·재사용은 `common/server/database.ts`, 실제 SQL·업무 저장은 각 `domain/*/server`가 담당합니다. [구조 검토 결과](docs/03-review/architecture-review.md)

괄호 폴더는 URL에 나타나지 않는 라우트 그룹입니다. 관리자 `(protected)/layout.tsx`가 인증을 확인한 뒤 `provider.tsx`에서 MUI·nuqs·Query 공급자를 조합합니다. QueryClient는 서버 요청별로 생성하며 브라우저에서는 보호 레이아웃이 유지되는 동안 재사용합니다. 목록의 서버 조회 결과를 Hydration으로 넘기고 이후 조건 변경은 URL과 Query 캐시로 처리합니다. 자세한 흐름과 라이브러리 선택 이유는 [학습 노트](docs/notes.md#공급자와-공통-모듈-분리)에 기록했습니다.

### 리팩토링 검증

**화면 디자인 개선** · FO의 카드형 로그인·회원가입과 읽기 중심 상세, BO의 반응형 내비게이션·분할 로그인·본문/운영 카드·처리 이력, 영역별 404·오류·로딩·빈 결과를 정리했습니다. shadcn과 Minimals 데모 및 공식 문서를 참고하되 유료 소스·이미지나 미구현 기능을 복사하지 않았습니다. [설계 근거와 검증 기록](docs/notes.md#fobo-화면-디자인-개선)

**2차 리팩토링 요약 · 2026-12-02** · Bulletproof React를 다시 분석해 공통 `Form`·HTML 필드·MUI 표, 작업별 API, 경로 생성·서버 환경 검증, ESLint 의존 경계를 적용했습니다. FO·BO 공유 모델·저장소·세션은 `domain`, 화면 조합은 `app`, 업무에 독립적인 부품은 `common`에 둡니다. API와 저장소의 응답은 Zod로 검증하고 기존 FO 서버 렌더링·BO Query/nuqs·인증·로딩/404 정책은 유지합니다. [전후 비교와 적용 근거](docs/notes.md#2026-12-02--2차-리팩토링--bulletproof-react-벤치마킹)

2차 검증은 Webpack 운영 빌드, 타입·ESLint 검사, HTTP 테스트 3개와 Playwright 13개를 모두 통과했습니다. 새 검증에는 잘못된 환경·응답 계약, 모듈 경계, 공통 폼의 라벨/오류 연결·동시 제출 차단·저장 실패 복구를 포함합니다. 변경 파일의 Prettier와 문서 링크도 확인했습니다. 개발 서버를 재시작한 뒤 실제 FO 목록과 관리자 로그인·검색·새로고침·로그아웃에서도 hydration/MUI 오류가 없음을 확인했습니다. 사용자 요청에 따라 2차 리팩토링으로 커밋하며 원격 반영 상태는 Git 기록으로 확인합니다. 이번 단계의 bkit 절차 누락과 이후 근거 중심 작업 기준도 [학습 노트](docs/notes.md#2026-12-02--2차-리팩토링--bulletproof-react-벤치마킹)에 명시했습니다.

**1차 리팩토링 요약** · 경로 연결(`app`), 업무별 기능(`features`), 공통 코드(`common`)를 분리했습니다. 관리자 공급자와 검색·표·페이징·조회 로직을 모듈화하고, nuqs URL 관리·서버 Hydration·의도 기반 prefetch·로딩/오류/404·폼 지연 로딩을 적용했습니다. 구조의 재사용성과 데이터 흐름을 정리한 작업이며, 별도 공통 서버·CDN 배포나 성능 개선 수치 측정은 후속 범위입니다. [전후 비교와 커밋 범위](docs/notes.md#2026-12-01--1차-리팩토링-요약)

리팩토링 구현과 회귀 검증을 완료했습니다. 타입 검사, Webpack 운영 빌드, HTTP 통합 테스트 3개와 Playwright 테스트 8개(운영 브라우저 5개·개발 모드 1개·URL/캐시 2개)가 통과했습니다. FO 회원가입·로그인·작성·수정·삭제, BO 검색·정렬·필터·URL 복원, Hydration·prefetch·오류 복구·영역별 404를 확인했습니다. MUI 사용자 정의 링크의 `nativeButton={false}` 설정과 키보드 이동도 검증했습니다. FO 목록은 `(board)/loading.tsx`가 자동 Suspense 경계를 생성합니다. 검증 범위와 후속 작업은 [작업 기록](docs/notes.md)에 기록했습니다.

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

**현재 기준은 v9.9.2**입니다. v9의 Prisma/PostgreSQL 저장·테스트 계층·공통 조회/인증 경계와 v9.9.1 샘플 위에서 README와 계층 역할을 점검했습니다. 버전은 학습·기능 이력이며 `package.json`의 패키지 버전과 별개입니다.

| 버전                      | 화면                                                    | 서버                                    | 저장                                |
| ------------------------- | ------------------------------------------------------- | --------------------------------------- | ----------------------------------- |
| v1 · 기본 게시판          | HTML·CSS, JavaScript                                    | Node.js HTTP, JavaScript                | 메모리                              |
| v2 · TypeScript           | HTML·CSS, TypeScript                                    | Node.js HTTP, TypeScript                | 메모리                              |
| v3 · React + Vite         | React 19, Vite 8, TypeScript                            | Node.js HTTP, TypeScript                | 메모리                              |
| v4 · Next.js              | Next.js 16 App Router, React 19, TypeScript, CSS        | Next.js Route Handler                   | 메모리                              |
| v5 · json-server          | Next.js 16 App Router, React 19, TypeScript, CSS        | Next.js Route Handler, json-server      | `db.json`                           |
| v7.1 · 관리자 목록        | 읽기 전용 관리자 목록, bkit 개발 기록                   | 기존 게시글 조회                        | `db.json`                           |
| v7.2 · 관리자 UI          | MUI 표·검색창·번호형 페이징                             | 기존 게시글 조회                        | `db.json`                           |
| v7.3 · 관리자 조회        | 작성자 필터·열 정렬, React Hook Form·Zod·TanStack Query | 관리자 목록 조회 API                    | `db.json`                           |
| v6.1 · 폼 검증            | Next.js 16 App Router, React Hook Form, Zod             | Next.js Route Handler, Zod, json-server | `db.json`                           |
| v6.2 · 공통 UI            | shadcn/ui, Tailwind CSS, React Hook Form, Zod           | Next.js Route Handler, Zod, json-server | `db.json`                           |
| v6.3 · 검색·페이징        | 제목 검색, 게시글 페이지 이동                           | Next.js 서버 조회와 게시글 목록 API     | `db.json`                           |
| v6.4 · 회원·권한          | 회원가입, 로그인, 로그아웃                              | 세션 확인과 게시글 소유권 검사          | `db.json`, `.board-auth/`           |
| v8 · 화면·운영            | FO 카드형 화면, BO 반응형 셸·상세·모바일 표, 공통 UI    | 관리자 숨김·복구·이력과 공개 조회 경계  | `db.json`, `.board-auth/`           |
| v9~v9.6 · DB 연결         | 기존 화면·인증 유지                                     | Prisma·DB 조회·이관·최소 권한 연결      | PostgreSQL(Supabase) 또는 기존 JSON |
| v9.7~v9.9 · 테스트·재사용 | Suspense·공통 조회/인증 경계                            | 공통 입력 검사·기존 API 유지            | 기존 저장 모드 유지                 |
| v9.9.1 · 샘플             | 읽기 전용 목록 파일·테스트 예시                         | 기존 공개 API 사용                      | 테스트는 MSW 응답                   |
| v9.9.2 · 구조 점검 (현재) | 문서·폴더 역할 안내 정리                                | 계층 의존 검토, 동작 변경 없음          | 기존 저장 모드 유지                 |

## 바로 실행

위 지원 Node.js 범위에서 저장소 루트를 기준으로 실행합니다. `npm run dev`는 concurrently로 json-server와 Next.js를 함께 실행합니다. PostgreSQL 모드에서도 개발 명령은 json-server를 띄우지만, 앱의 게시글·회원·세션 저장은 PostgreSQL을 사용합니다.

```bash
cd board/ui
npm ci
npm run dev
```

[localhost:3000](http://localhost:3000)에서 **회원가입 → 글쓰기 → 저장 → 상세 → 수정**을 눌러 보세요. 가입과 동시에 로그인됩니다. 로그아웃하거나 다른 계정으로 로그인하면 같은 글을 읽을 수 있고 작성자에게만 수정·삭제 버튼이 보입니다.

**환경 변수가 없는 새 환경은 JSON 모드**입니다. 이때 글은 `db.json`, 회원 정보·세션은 Next.js만 읽는 `.board-auth/`에 저장됩니다. `BOARD_AUTH_DIR`로 파일 저장 위치를 바꿀 수 있습니다. **PostgreSQL 모드**는 아래 [연결 설정과 실습](#연결-설정과-실습)에 따라 준비하며, 이후 게시글·회원·세션은 DB에 저장됩니다. `Ctrl+C`로 두 개발 서버를 함께 종료합니다.

관리자 화면은 사용자 회원가입과 별도의 로그인입니다. 개발 서버 실행 후 [관리자 목록](http://localhost:3000/admin)에 접속하면 로그인 화면으로 이동합니다. 개발용 기본 아이디는 `admin`, 비밀번호는 `admin1234`입니다. IP 제한은 아직 적용하지 않았습니다.

이 계정은 학습용입니다. 운영 빌드에는 기본 계정이 없으며 테스트할 때 서버 환경 변수 `BOARD_ADMIN_USER`와 `BOARD_ADMIN_PASSWORD`를 지정해야 합니다. 실제 운영에서는 별도의 인증·권한 관리와 IP 제한이 필요합니다.

- **Docker 개발 컨테이너**에서는 `npm run dev -- --hostname 0.0.0.0`으로 실행합니다. 원격 VS Code에서는 **Ports** 탭에서 3000번을 전달하고 **Open in Browser**를 누릅니다.
- **Next.js 포트**는 기본 3000이며 사용 중이면 `npm run dev -- --port 3002`로 바꿀 수 있습니다. Next.js가 호출하는 json-server 주소는 기본 `http://127.0.0.1:3001`이며, 외부에서 별도로 실행한 json-server를 사용하려면 Next.js의 서버 환경 변수 `JSON_SERVER_URL`을 지정합니다.
- **빌드한 결과 실행**은 `npm run build` 후 `npm start`입니다. JSON 모드는 별도 터미널에서 `npm run dev:db`도 실행하고, PostgreSQL 모드는 준비된 DB에 연결합니다. Docker에서는 `npm start -- --hostname 0.0.0.0`을 사용합니다.

## 변경 내용

| 날짜       | 버전      | 순번 | 내용                                                                        |
| ---------- | --------- | ---- | --------------------------------------------------------------------------- |
| 2026-11-26 | `v1`      | 1    | Node.js로 화면과 게시글 API를 제공                                          |
| 2026-11-27 | `v2`      | 1    | 화면과 서버에 TypeScript 적용 및 게시글 타입 공유                           |
| 2026-11-27 | `v2`      | 2    | npm으로 의존성 설치와 빌드·실행 명령 관리                                   |
| 2026-11-27 | `v3`      | 1    | 게시판 화면을 React 컴포넌트로 전환하고 Vite로 빌드                         |
| 2026-11-27 | `v4`      | 1    | Next.js에서 목록·상세 URL과 게시글 API를 연결                               |
| 2026-11-27 | `v5`      | 1    | json-server로 게시글을 파일에 저장                                          |
| 2026-11-27 | `v6.1`    | 1    | React Hook Form과 Zod로 글쓰기·수정 폼과 API 입력 검증                      |
| 2026-11-27 | `v6.2`    | 1    | Tailwind CSS 테마와 shadcn/ui 공통 컴포넌트 적용                            |
| 2026-11-27 | `v6.3`    | 1    | URL 기반 제목 검색과 5개 단위 페이징                                        |
| 2026-11-27 | `v6.4`    | 1    | 회원가입·로그인·로그아웃과 작성자 권한 적용                                 |
| 2026-11-28 | `v7.1`    | 1    | bkit으로 개발 과정을 기록하고 읽기 전용 관리자 목록 추가                    |
| 2026-11-28 | `v7.2`    | 1    | 관리자 목록에 MUI와 번호형 페이징 적용                                      |
| 2026-11-28 | `v7.3`    | 1    | 작성자 필터·열 정렬과 조건별 조회 캐시 추가                                 |
| 2026-11-30 | `v7.4`    | 1    | FO 병합과 관리자 화면·API의 서버 권한 검사                                  |
| 2026-12-02 | `v8`      | 1    | FO 인증·목록·상세와 BO split 로그인·반응형 셸·운영 상세 개선                |
| 2026-12-02 | `v8`      | 2    | 공통 Card·PageShell·StatusPage와 모바일 표 가독성 개선, 숨김·복구 회귀 검증 |
| 2026-12-03 | `v9~v9.9` | 1    | Prisma/Supabase 전환·관리자 갱신·테스트 계층·공통 조회/인증 구조            |
| 2026-12-03 | `v9.9.1`  | 1    | 신규 개발자용 목록/API 샘플과 단위·화면 테스트                              |
| 2026-12-03 | `v9.9.2`  | 1    | README 현재 버전·기술 스택·폴더 구조·저장 모드와 계층 역할 대조             |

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

## v9.6 완료 · Prisma와 PostgreSQL 저장

기존 인증을 유지하는 설계를 승인받아 DB 저장소를 구현했습니다. **Supabase 실제 Prisma 연결·migration·원본 이관과 백업 복원 검증을 완료했습니다.** CA 인증서로 서버를 검증하며 앱 전용 최소 권한 계정을 사용합니다. 게시글 15개·회원 2개·운영 이력 3개와 유효 세션을 보존했습니다. 로컬 `.env.local`은 `BOARD_STORAGE=postgres`로 전환했습니다. 이미 실행 중인 개발 서버는 재시작해야 새 설정을 읽습니다.

**PostgreSQL**은 데이터를 저장하는 DB, **Supabase**는 그 DB를 제공하는 서비스, **Prisma**는 TypeScript에서 DB를 다루는 도구입니다. 목표 흐름은 `FO·BO → Next.js 인증·API → Prisma → Supabase PostgreSQL`입니다. [Bulletproof React](https://github.com/alan2207/bulletproof-react/tree/master/apps/nextjs-app/src)의 책임 분리와 [HEROPY 글](https://www.heropy.dev/p/bCffI2)의 설명 흐름을 참고했습니다.

| 단계 | 무엇을 배우고 바꿨는가                                        | 상태                                  |
| ---- | ------------------------------------------------------------- | ------------------------------------- |
| v9.1 | Prisma 7.10.1·pg, 서버 환경 검증, 전용 board 스키마·migration | Supabase 적용·TLS·최소 권한 검증 완료 |
| v9.2 | DB 검색·정렬·페이징과 숨김/복구 트랜잭션                      | 구현·로컬 검증                        |
| v9.3 | 기존 scrypt·쿠키를 유지한 회원·FO/BO 세션 DB 저장             | 구현·로컬 검증                        |
| v9.4 | 원본 dry-run·백업·이관·충돌 방지와 회귀                       | 실제 원격 이관·별도 DB 백업 복원 완료 |

[완료 기록](docs/04-report/features/board-database.report.md) · [계획](docs/01-plan/features/board-database.plan.md) · [설계](docs/02-design/features/board-database.design.md) · [실행 계획](docs/02-design/features/board-database.do.md) · [작업 노트](docs/notes.md#v9--prisma와-postgresql-저장-구현)

### 연결 설정과 실습

1. `.env.example`을 참고해 **로컬 `.env.local`** (또는 `.env`)를 만듭니다. 비밀 파일은 Git에서 제외됩니다.
2. `DATABASE_URL`은 앱 실행용 DB 역할, `DIRECT_URL`은 migration용 역할의 주소입니다. 원격은 `sslmode=verify-full`을 명시합니다. Supabase Connect에서 주소를 확인하고 비밀번호의 특수문자는 URL 인코딩합니다. 채팅이나 소스 코드에 비밀번호를 적지 않습니다.
   인증서 체인 오류가 나면 Supabase Database Settings → SSL Configuration에서 CA 인증서를 내려받아 `.certs/prod-ca-2021.crt`에 저장하고, 두 URL에 `sslrootcert=/절대경로/prod-ca-2021.crt`를 추가합니다. TLS 검증은 유지합니다. CLI는 기존 프로세스 환경 변수 → `.env.local` → `.env` 순서로 값을 선택합니다.
3. 새 환경은 `npm ci` 후 `npm run db:generate`로 Client를 생성합니다. migration은 전용 `board` 스키마를 관리하며 CLI가 `schema=board`를 지정해 이력 테이블도 같은 스키마에 둡니다. 실제 DB에서 `migrate reset`은 실행하지 않습니다.
4. 관리자 권한으로 `prisma/runtime-permissions.sql`을 검토·적용하고 실제 앱 로그인 역할에 `board_runtime` 그룹을 부여합니다. 이 그룹은 RLS 아래에서 업무 테이블의 DML만 허용하며 migration 이력·DDL·다른 스키마 권한은 받지 않습니다. 실제 로그인 역할·비밀번호는 이 SQL에 저장하지 않습니다.
5. 먼저 dry-run과 백업·대상 확인을 마치고 쓰기를 중지한 뒤 실제 이관합니다. 전체 검증 후 `BOARD_STORAGE=postgres`로 전환합니다. DB 실패 시 JSON으로 자동 우회하지 않습니다.

```bash
npm run db:validate
npm run db:migrate
npm run db:check
npm run db:import
# 실제 이관은 명시적 대상 확인 후에만 실행합니다. 호스트/DB명에는 비밀번호를 넣지 않습니다.
# npm run db:import -- --apply --target DB_HOST/DB_NAME
npm run db:prune
```

`db:import`는 기본적으로 원본을 읽기만 합니다. `--apply` 시 `.board-backups/`에 원본을 보존하고 한 트랜잭션으로 이관합니다. 같은 원본은 건너뛰고 계정·글·세션 원본이 바뀌어 기존 ID와 충돌하면 덮어쓰지 않고 실패합니다. 이미 이관한 뒤 새 로컬 로그인이 생겼다면 쓰기를 멈추고 최종 원본과 대상을 다시 대조해야 합니다. DB 신규 쓰기가 발생한 뒤에는 환경 변수만 되돌리는 복구를 하지 않습니다.

### 사용자 DB를 건드리지 않는 검증

```bash
npm run typecheck
npm run lint
npm run build -- --webpack
node --test server.test.mjs
npm run test:browser
# 운영 빌드가 준비된 뒤 실행: 임시 PostgreSQL 생성 → migration/권한 적용 → DB 테스트 → 컨테이너 제거
bash scripts/test-database.sh
```

DB 테스트에는 실제 Chromium → API → Prisma → PostgreSQL의 가입·로그인·작성·수정·운영·삭제와 두 Next 서버의 세션 공유가 포함됩니다. 최종 검증은 타입·린트·기본 npm test(Turbopack 빌드+HTTP3)·Playwright20·격리 PostgreSQL9가 통과했습니다. 이 테스트용 Docker 사용은 추후 NestJS API 연결 단계를 완료한 뜻이 아닙니다. [진행 분석](docs/03-analysis/board-database.analysis.md)에 실제 통과 결과와 남은 제약을 기록합니다.

## 후속 계획

| 버전 제안      | 범위                                  | 완료 기준                                                   |
| -------------- | ------------------------------------- | ----------------------------------------------------------- |
| v9 (완료 이력) | 실제 DB 및 회원·세션·운영 이력 영속화 | 기존 완료 기록은 위 v9.6 절, 테스트·재사용 보완은 v9.7~v9.9 |
| v10            | 개발/운영 환경 분리와 외부 접속 배포  | HTTPS·비밀 관리·백업/복구·외부 사용자 핵심 흐름 검증        |
| v11 (당시 제안) | 테스트 체계 정리                     | v9.7 테스트 계층 기반 CI·검사 대상 확대, Playwright 유지    |

**현재 연결 학습 순서**: ① Prisma + Supabase의 PostgreSQL → ② v11 Java + Spring Boot + PostgreSQL API 서버 → ③ v12 Docker의 PostgreSQL + NestJS API 서버. 1단계는 실제 연결·이관을 검증했고 2·3단계는 미착수입니다. 후속 API 연결 방식과 인증 책임, DB 공유 여부는 각 단계에서 설계합니다. 위 테스트 체계의 v11 표기는 과거 제안이며 테스트는 각 작업과 함께 진행합니다. [상세 로드맵](docs/notes.md#후속-계획과-작업-기준)을 확인합니다.

테스트는 각 변경과 함께 작성합니다. v8 당시 Node HTTP 3개와 Playwright 18개를 검증했으며(v9 최종 검증은 위 절 참고) **일부 작업에서 TDD를 수행했지만 전체 프로젝트의 전면 TDD를 뜻하지 않습니다**. 도구별 정의·사용 예시·선정 근거와 필수 운영 점검은 [작업 노트](docs/notes.md#후속-계획과-작업-기준)에 정리했습니다.

관리자 조회/운영 권한 세분화와 권한별 메뉴·버튼, IP 접근 제한, 공통 패키지/CDN 분리는 **추후 적용할 보류 항목**입니다. 기존 인증·작성자 권한·관리자 API 검사는 유지합니다. 다음 구현은 Java + Spring Boot + PostgreSQL API 연결입니다. 기존 화면/API 계약과 인증 전달·서버 인가·DB 소유 범위를 먼저 설계합니다. 유료 서비스나 외부 배포는 이번 커밋 범위에 포함하지 않습니다.

### v9.5 · 관리자 목록 갱신 보완

관리자에서 같은 전체 조건으로 검색하거나 방문한 페이지로 돌아갈 때도 최신 서버 결과를 다시 요청하도록 보완했습니다. 기존 30초 메모리 캐시 때문에 변경이 늦게 보이던 문제입니다. [원인과 동작 설명](docs/notes.md#v95--관리자-전체-검색페이지-최신-조회-보완)을 참고합니다.

### v9.6 · Prisma 연결 코드 검토

블로그와 현재 구조를 비교해 지연 생성·Client 재사용은 유지하고, 연결/풀 대기10초·공유 주소 불일치 거부·회원 세션 최소 조회를 보완했습니다. [예제와 다른 이유와 검토 결과](docs/temp/prisma-review-guide.md)를 확인합니다. 환경변수나 생성 Client를 변경한 뒤에는 개발 서버를 재시작합니다.

커밋 전 전체 검증에서 초기화 전 검색 클릭 가능 상태를 추가로 확인해, 관리자 검색 버튼을 폼 준비 후 활성화하도록 보완했습니다.

### v9.7 · Jest 없이 Vitest·RTL·MSW

작은 규칙은 Vitest, 관리자 화면은 RTL+MSW, 실제 브라우저·DB 연결은 기존 Playwright·PostgreSQL 통합 검사로 나눕니다. 새 단위 7개·컴포넌트 6개를 추가했습니다. 수동 재시도 중 진행 안내와 비활성 버튼은 실패 테스트부터 작성해 구현했습니다.

```bash
npm run test:fast       # 빠른 13개
npm run test:watch      # 변경 감시
npm run test:all        # 테스트 타입·lint·빠른 검사·빌드·HTTP·Playwright
bash scripts/test-database.sh # 별도 Docker PostgreSQL 통합 검사
```

Jest는 추가하지 않았습니다. Node는 `^22.18.0 || ^24.0.0 || >=26.0.0`, TypeScript는 MSW 호환 조건에 맞춘 5.9.3입니다. [쉬운 설명과 TDD 예시](docs/temp/testing-guide.md) · [작업 기록](docs/notes.md#v97--jest-없이-빠른-테스트와-tdd).

Spring Boot + PostgreSQL, 이후 Docker PostgreSQL + NestJS 연결 계획은 유지합니다.

**v9.7 최종 검증** · 테스트 타입·lint·프로덕션 빌드, Vitest 13개, HTTP 3개, Playwright 24개, 격리 PostgreSQL/연결 12개가 통과했습니다. 사용자 DB는 변경하지 않았고 commit/push는 하지 않았습니다.

### v9.8 · Suspense 조회와 가독성 정리

관리자 목록은 `useSuspenseQuery`를 사용합니다. 데이터 없는 요청은 `Suspense`, 실패 화면은 `ErrorBoundary`, 재시도 복구는 `QueryErrorResetBoundary`가 담당합니다. 검색 폼은 실패해도 유지하고 401/403에는 로그인 안내를 보여 줍니다. 별도 `retrying` 상태는 제거했습니다.

API를 기능별 파일에 모으고 전달용 hook/표 wrapper·중복 선택 필드·날짜 formatter를 정리해 src 파일을 8개 줄였습니다. JSON 요청·페이지 크기·암호 파라미터를 공유하며, 중요한 오류·인증·트랜잭션 경계에는 이유를 주석으로 남겼습니다.

빠른 검사는 `npm run test:fast`로 20개(단위 8·컴포넌트 12)를 실행합니다. 전체 명령은 위 v9.7과 같으며, [조회 흐름과 학습 가이드](docs/temp/testing-guide.md) · [설계](docs/02-design/features/board-suspense.design.md) · [작업 기록](docs/notes.md#v98--suspense-전환과-전체-코드-가독성-정리)을 참고합니다.

일반 오류는 같은 조건 재검색으로도 복구합니다. 인증 오류 경계는 URL 변경으로 풀지 않아 뒤로 가기로 다른 조건의 캐시가 다시 보이지 않도록 합니다.

**v9.8 최종 검증** · 테스트 타입·lint·프로덕션 빌드, Vitest 20개, HTTP 3개, Playwright 24개가 통과했습니다. DB 관련 리팩토링 후 격리 Docker PostgreSQL/연결 12개도 통과했습니다. 독립 리뷰의 두 수정 사항을 반영한 재검토에서 추가 조치 항목은 없었습니다. 커버리지는 측정하지 않았고 commit/push는 하지 않았습니다.

### v9.9 · 여러 메뉴에서 재사용하는 구조

로딩·조회 오류·재시도는 공통 `QueryBoundary`로 묶고, 인증 오류는 보호 레이아웃의 `AdminAccessBoundary`에서 한 번 처리합니다. 보호 Provider에 인증 오류 정책도 한 번 주입하므로 조회·저장의 401/403 처리를 hook마다 복사하지 않습니다. 각 메뉴는 query와 데이터 UI를 작성하고 공통 경계를 조합합니다. 같은 조건 검색·인증 뒤 캐시 숨김은 유지합니다.

메뉴 항목은 `config/navigation.ts`, 현재 메뉴 판정은 `common/lib/navigation.ts`로 분리했습니다. API의 크기·JSON·schema 검증은 `readValidatedJson`, 일반/관리자 쿠키의 프로토콜 판단은 `isSecureRequest`를 공유합니다. 폼·필드·표·HTTP는 기존 공통 모듈을 계속 사용합니다.

[새 메뉴 연결 예시와 공통화 기준](docs/temp/reuse-guide.md) · [설계](docs/02-design/features/board-reuse.design.md) · [작업 기록](docs/notes.md#v99--여러-메뉴를-위한-모듈화와-재사용).

**v9.9 최종 검증** · 테스트 타입·lint·빌드, Vitest 45개(단위24/컴포넌트21), HTTP3, Playwright25, 격리 PostgreSQL/연결12가 통과했습니다. 테스트 도우미의 Provider 정책 보존 수정 후 관련 11개도 재검증했습니다. 독립 리뷰의 운영 Mutation 인증 오류를 보완했고 재검토에서 제품 코드의 추가 조치 항목은 없었습니다. commit/push는 하지 않았습니다.
