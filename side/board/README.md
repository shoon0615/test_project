# 게시판

누구나 글을 읽을 수 있고, 회원은 글을 쓰고 자기 글을 수정·삭제할 수 있는 사용자용(FO) 게시판입니다.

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
- **검증** · Zod 4.6.7로 폼과 API의 검증 규칙 공유, @hookform/resolvers 5.9.2로 폼과 스키마 연동
- **Package Manager** · npm
- **API** · Next.js Route Handler, JSON
- **Storage** · json-server 0.17.4와 `db.json`
- **회원·세션** · 로컬 서버 전용 `.board-auth/`, Node.js scrypt, HTTP-only 쿠키

json-server는 개발용 REST API를 제공하며 게시글을 `db.json`에 저장합니다. 같은 파일을 유지하면 서버를 재시작해도 글이 남습니다.

### 폴더 구조

```text
side/board/
├── src/
│   ├── app/                         # Next.js 화면과 URL
│   │   ├── layout.tsx                # 공통 화면 틀
│   │   ├── globals.css               # 공통 스타일
│   │   ├── page.tsx                  # / — 게시글 목록
│   │   ├── posts/
│   │   │   └── [id]/page.tsx           # /posts/{id} — 게시글 상세
│   │   └── api/posts/
│   │       ├── route.ts              # /api/posts — 목록·작성
│   │       └── [id]/route.ts           # /api/posts/{id} — 상세·수정·삭제
│   ├── components/                  # 글쓰기 폼, 대화상자, 수정·삭제 버튼
│   │   └── ui/                       # shadcn/ui 공통 컴포넌트
│   ├── lib/utils.ts                 # Tailwind 클래스 조합 함수
│   ├── server/                      # 입력 검사와 json-server 연결
│   │   ├── post-http.ts
│   │   └── posts.ts
│   ├── api.ts                       # 화면에서 API를 호출하는 함수
│   └── post.ts                      # 화면과 서버가 공유하는 게시글 타입과 입력 스키마
├── db.json                         # 게시글 저장 파일
├── components.json                 # shadcn/ui 컴포넌트 추가 설정
├── postcss.config.mjs               # Tailwind CSS 빌드 설정
├── docs/notes.md                    # 버전별 작업 기록과 학습 노트
├── server.test.mjs                  # 화면과 API 통합 테스트
├── package.json                     # 의존성과 실행 명령
└── tsconfig.json                    # TypeScript 설정과 @/ 경로 별칭
```

### 버전별 기술 변화

| 버전 | 화면 | 서버 | 저장 |
| --- | --- | --- | --- |
| v1 · 기본 게시판 | HTML·CSS, JavaScript | Node.js HTTP, JavaScript | 메모리 |
| v2 · TypeScript | HTML·CSS, TypeScript | Node.js HTTP, TypeScript | 메모리 |
| v3 · React + Vite | React 19, Vite 8, TypeScript | Node.js HTTP, TypeScript | 메모리 |
| v4 · Next.js | Next.js 16 App Router, React 19, TypeScript, CSS | Next.js Route Handler | 메모리 |
| v5 · json-server | Next.js 16 App Router, React 19, TypeScript, CSS | Next.js Route Handler, json-server | `db.json` |
| v6.1 · 폼 검증 | Next.js 16 App Router, React Hook Form, Zod | Next.js Route Handler, Zod, json-server | `db.json` |
| v6.2 · 공통 UI | shadcn/ui, Tailwind CSS, React Hook Form, Zod | Next.js Route Handler, Zod, json-server | `db.json` |
| v6.3 · 검색·페이징 | 제목 검색, 게시글 페이지 이동 | Next.js 서버 조회와 게시글 목록 API | `db.json` |
| v6.4 · 회원·권한 (현재) | 회원가입, 로그인, 로그아웃 | 세션 확인과 게시글 소유권 검사 | `db.json`, `.board-auth/` |

## 바로 실행

Node.js 22.18 이상(22 계열) 또는 24 이상에서 저장소 루트를 기준으로 실행합니다. `npm run dev`는 concurrently로 json-server와 Next.js를 한 터미널에서 함께 실행합니다.

```bash
cd side/board
npm ci
npm run dev
```

[localhost:3000](http://localhost:3000)에서 **회원가입 → 글쓰기 → 저장 → 상세 → 수정**을 눌러 보세요. 가입과 동시에 로그인됩니다. 로그아웃하거나 다른 계정으로 로그인하면 같은 글을 읽을 수 있고 작성자에게만 수정·삭제 버튼이 보입니다.

글은 `db.json`에 기록됩니다. 회원 정보와 세션은 Next.js만 읽는 `.board-auth/`에 저장됩니다. 저장 위치는 서버의 `BOARD_AUTH_DIR`로 바꿀 수 있습니다. `Ctrl+C`를 누르면 두 개발 서버가 함께 종료됩니다.

- **Docker 개발 컨테이너**에서는 `npm run dev -- --hostname 0.0.0.0`으로 실행합니다. 원격 VS Code에서는 **Ports** 탭에서 3000번을 전달하고 **Open in Browser**를 누릅니다.
- **Next.js 포트**는 기본 3000이며 사용 중이면 `npm run dev -- --port 3002`로 바꿀 수 있습니다. Next.js가 호출하는 json-server 주소는 기본 `http://127.0.0.1:3001`이며, 외부에서 별도로 실행한 json-server를 사용하려면 Next.js의 서버 환경 변수 `JSON_SERVER_URL`을 지정합니다.
- **빌드한 결과 실행**은 `npm run build` 후 별도 터미널에서 `npm run dev:db`를 실행한 상태에서 `npm start`를 실행합니다. Docker에서는 `npm start -- --hostname 0.0.0.0`을 사용합니다.

## 변경 내용

| 날짜       | 버전 | 순번 | 내용                                              |
| ---------- | ---- | ---- | ------------------------------------------------- |
| 2026-11-26 | `v1` | 1    | Node.js로 화면과 게시글 API를 제공                |
| 2026-11-27 | `v2` | 1    | 화면과 서버에 TypeScript 적용 및 게시글 타입 공유 |
| 2026-11-27 | `v2` | 2    | npm으로 의존성 설치와 빌드·실행 명령 관리         |
| 2026-11-27 | `v3` | 1    | 게시판 화면을 React 컴포넌트로 전환하고 Vite로 빌드 |
| 2026-11-27 | `v4` | 1    | Next.js에서 목록·상세 URL과 게시글 API를 연결 |
| 2026-11-27 | `v5` | 1    | json-server로 게시글을 파일에 저장 |
| 2026-11-27 | `v6.1` | 1    | React Hook Form과 Zod로 글쓰기·수정 폼과 API 입력 검증 |
| 2026-11-27 | `v6.2` | 1    | Tailwind CSS 테마와 shadcn/ui 공통 컴포넌트 적용 |
| 2026-11-27 | `v6.3` | 1    | URL 기반 제목 검색과 5개 단위 페이징 |
| 2026-11-27 | `v6.4` | 1    | 회원가입·로그인·로그아웃과 작성자 권한 적용 |

## 학습 로드맵

| 순서 | 읽을 곳                                               | 해볼 것                                          |
| ---- | ----------------------------------------------------- | ------------------------------------------------ |
| 1    | [v1 · Node.js와 HTTP](docs/notes.md#nodejs와-http)    | 글을 저장하고 브라우저에서 HTTP 요청과 응답 확인 |
| 2    | [v2 · TypeScript](docs/notes.md#typescript)           | 제목에 숫자를 넣었을 때 타입 오류 확인           |
| 3    | [v2 · npm과 설정 파일](docs/notes.md#npm과-설정-파일) | `npm start`가 빌드한 JavaScript의 위치 확인      |
| 4 | [v3 · React와 Vite](docs/notes.md#react와-vite) | 입력 상태를 따라가고 글 저장 뒤 React 화면 갱신 확인 |
| 5 | [v4 · Next.js](docs/notes.md#nextjs) | 상세 URL을 새 탭에서 열고 API 응답과 비교 |
| 6 | [v5 · json-server](docs/notes.md#json-server) | 글을 저장하고 두 서버를 재시작한 뒤 같은 글 확인 |
| 7 | [v6.1 · React Hook Form과 Zod](docs/notes.md#react-hook-form과-zod) | 빈 폼을 제출해 필드별 오류를 보고, 글을 열어 수정 폼의 초기값 확인 |
| 8 | [v6.2 · Tailwind CSS와 shadcn/ui](docs/notes.md#tailwind-css와-shadcnui) | 키보드로 글쓰기 열기·닫기와 포커스 복귀 확인 |
| 9 | [v6.3 · 검색과 페이징](docs/notes.md#검색과-페이징) | 제목 검색 후 URL로 결과 복원 |
| 10 | [v6.4 · 회원과 권한](docs/notes.md#회원과-권한) | 두 계정으로 같은 글을 열어 수정·삭제 권한 비교 |

다음은 [실제 DB·인증 인프라와 관리자 화면](docs/notes.md#다음-계획)을 검토하는 단계입니다.
