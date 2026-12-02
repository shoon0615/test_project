# 게시판 인수인계 · v7.4 통합

## 다음 채팅에서 먼저 확인할 것

- 작업 폴더는 `side/board/`, 통합 대상 브랜치는 `feature/side-fo-ui`이다.
- **v7.1과 v7.2의 코드·문서는 구현하고 검증했다.** 다음 작업 전에 `git status --short --branch`로 로컬 변경을 확인한다.
- v7.4에서 v6 FO와 v7 BO를 병합하고 독립 관리자 로그인과 서버 권한 검사를 적용했다.
- **json-server는 프로젝트를 먼저 완성하기 위한 임시 저장소**다. 실제 DB와 운영용 인증은 관리자 흐름을 완성한 뒤 검토한다. SQLite는 이전 대화에서 생략하기로 했다.

## 리팩토링 완료와 후속 작업

### 최신 커밋 범위와 다음 제안

사용자 요청으로 게시글 운영 기능과 FO·BO 디자인을 `기능: 게시글 숨김·복구와 FO·BO 화면 개선` 커밋 범위로 정리한다. 개발 테스트의 API 응답 대기를 trace 근거로 보완한 뒤 HTTP 3개·Playwright 18개와 타입·린트·포맷을 다시 통과했다. 실제 커밋·push 상태와 해시는 Git 기록으로 확인한다. 다음 제안은 관리자 조회/운영 권한 정책과 권한 기반 메뉴·버튼·API 연결이며 아직 착수하지 않았다. [근거와 범위](notes.md#게시글-운영화면-개선-커밋과-후속-작업)를 확인한다. 이번 커밋 전에는 별도 Next.js 프로세스가 3000번 포트를 사용 중이었고, 해당 프로세스는 종료하지 않았다. 아래 디자인 작업의 포트 종료 기록은 당시 상태다.

### FO·BO 디자인 개선

사용자가 승인한 shadcn FO / Minimals 참고 MUI BO 디자인의 구현·검증을 완료했다. 공통 Card·PageShell·StatusPage, FO 인증·목록·상세, BO split 로그인·반응형 AdminShell·본문/운영 카드·기록·상태 Chip·테마를 정리했다. 인증·권한·숨김/복구·Query/nuqs와 실제 404는 유지한다. 모바일 표의 최소 열 너비·스크롤 안내까지 보완한 최종 코드로 빌드·타입·린트·포맷, HTTP 3개·Playwright 18개가 통과했다. [notes](notes.md#fobo-화면-디자인-개선)의 근거와 대표 스크린샷 검토 기록을 확인한다. 3000번 서버는 종료 상태이며 사용자 요청으로 이번 디자인과 운영 기능을 함께 커밋하며 원격 반영 상태는 Git 기록으로 확인한다.

### 관리자 게시글 운영 기능

관리자가 BO 상세에서 사유와 함께 숨김·복구하고 목록의 공개 상태 필터와 운영 기록을 조회하도록 구현·검증했다. 승인된 설계·실행·검증 기록은 [notes](notes.md#관리자-게시글-숨김복구)를 우선 확인한다. 공개 조회는 운영 정보를 제외하고 숨김 글에 404를 반환하며 작성자 수정·삭제도 차단한다. 사용자 DB는 변경하지 않는다. bkit 상태는 설치된 로컬 핸들러로 갱신하며, 고정 문서 경로 검사가 notes를 인식하지 않는 제약을 기록했다. 사용자 요청으로 디자인 변경과 함께 커밋·push 범위에 포함한다.

### 2026-12-02 · 2차 리팩토링

Bulletproof React `9506629e`를 다시 검토해 현재 Next.js 16 구조에 적용했다. 사용자 요청으로 **2차 리팩토링 커밋 범위**로 정리하며 실제 커밋·push 상태는 Git 기록으로 확인한다. [전후 비교와 적용 기준](notes.md#2026-12-02--2차-리팩토링--bulletproof-react-벤치마킹)을 먼저 읽는다.

이번 2차 작업은 bkit 절차를 수행하지 않았다. 이후에는 착수 전에 bkit·Superpowers 절차를 확인하고 공식 문서·사용자 제공 참고 URL을 근거로 사실과 설계 판단·검증 결과를 구분해 기록한다. 사후 기록을 당시 수행한 절차로 표시하지 않는다.

- 공유 업무는 `domain/posts`·`domain/auth`, 화면 조합은 `app/(board)/_components`, 범용 폼·MUI 표는 `common/components`로 구분한다. `features`끼리 직접 참조하지 않는다.
- 화면/API 주소는 `config/paths.ts`, 비밀 환경은 `config/server.ts`에서 관리한다. API는 작업별 파일과 응답 스키마 검증을 사용한다.
- 기존 FO 서버 갱신, BO Query·nuqs·Hydration, FO 목록 자동 Suspense, 독립 관리자 인증과 상세 HTTP 404를 유지했다.
- Webpack 빌드·타입 검사·HTTP 3개·Playwright 13개를 통과했다. `npm run lint`는 Next.js 권장 규칙과 의존 방향·순환 참조·직접 서버 import를 검사한다.
- 소스·새 테스트·설정의 lint/Prettier, 공백 오류·문서 링크를 확인했다. 실제 개발 서버도 기존 3000/3001 포트·`0.0.0.0` 설정으로 재시작했고 FO 목록 및 BO 로그인·검색·새로고침·로그아웃에서 hydration/MUI 오류가 없었다.
- 실제 성능 개선 수치를 측정하거나 공통 서버·CDN을 배포한 작업은 아니다. 새 버전 문서는 만들지 않고 README·notes와 이 인수인계에 기록한다.

### 1차 리팩토링 기록

사용량 제한으로 중단했던 구현·검증을 재개해 2026-12-01에 완료했고 사용자 요청에 따라 1차 리팩토링 커밋 범위로 정리했다. [전후 비교 요약](notes.md#2026-12-01--1차-리팩토링-요약), [상세 변경과 선택 근거](notes.md#공급자와-공통-모듈-분리), [현재 구조](../README.md)를 먼저 확인한다. 커밋 해시와 원격 반영 상태는 `git log -1`과 `git status --short --branch`로 확인한다.

- 적용한 작업: `app`·`features/posts`·`features/auth`·`features/admin-posts`·`common` 경계 정리, 보호 라우트 그룹과 공급자 조합, 서버 Hydration·Suspense, nuqs, Query Devtools, 의도 기반 API/경로 prefetch, 로딩·오류·404, 글쓰기 폼 지연 로딩, 서버 전용 모듈 표시.
- 통과한 검증: `npm run typecheck`, `npm run build -- --webpack`, `node --test server.test.mjs`의 3개 테스트. 커밋 전 기존 운영 빌드로 HTTP 테스트를 재실행하고 `npm run test:browser` 전체 8개도 개발 Turbopack 검증을 포함해 통과했다. 소스·새 테스트·설정의 Prettier, 공백 오류와 문서의 로컬 파일 링크도 확인했다.
- MUI 링크 보완: 초기화·페이징에 `nativeButton={false}`와 링크 역할을 명시했다. 개발 모드 경고·링크 속성·키보드 탐색을 회귀 검증한다. FO 목록은 `(board)/loading.tsx`의 자동 Suspense 경계를 유지한다.
- 개발 서버 복구: 서버 측 nuqs adapter 오류 후 hydration 오류와 HMR 연결 실패가 발생했다. 공급자 코드 변경 없이 같은 호스트 설정으로 개발 서버를 재시작해 실제 관리자 로그인·검색·새로고침을 확인했다. 내부 상태 손상의 구체적인 원인은 미확정이다. 개발 회귀 테스트는 기본 Turbopack에서 hydration·nuqs 오류까지 검사하며 통과했다. 3000/3001 개발 서버는 다시 실행 중이다.
- 브라우저 확인: BO 검색·정렬·작성자 필터·페이지 캐시·URL 복원·로그아웃·인증 만료·오류 복구, FO 회원가입·로그인·지연 로딩한 작성·수정·삭제·저장 실패 시 입력 보존, 모바일 화면·스트리밍·prefetch·FO/BO 404.
- 중단 당시 테스트 실패는 실제 MUI 정렬 역할(`button`)과 앱 오류 영역(`main` 내부 `alert`)에 맞게 선택자를 수정해 해결했다. 미등록 `/admin/*` 주소도 BO 404를 사용한다.
- 환경 주의: 기본 Turbopack 빌드는 자식 프로세스 포트 바인딩 제한으로 완료하지 못했다. 최종 운영 빌드는 Webpack으로 검증했다. 기존 전체 파일의 Prettier 차이는 일괄 수정하지 않는다.
- Git 작업 기준: 사용자의 커밋 요청은 **commit과 GitHub push를 함께** 수행한다. 이번 1차 리팩토링도 같은 기준으로 반영한다.
- 보존할 파일: 사용자 변경 `db.json`, 게시판 밖 `frontend/test/bkit_temp/.bkit-codex`. 테스트는 임시 DB·세션·포트를 사용한다.

기존에 보관한 관리자 게시글 숨김·복구, 공개 상태 필터, 운영 기록, 실제 DB·운영 인증 작업은 별도 요청에 따라 진행한다. 이번 리팩토링 완료가 해당 기능의 구현 완료를 뜻하지는 않는다.

## 브랜치 기준

| 항목 | 기준 |
| --- | --- |
| FO 작업 브랜치 | `feature/side-fo-ui-v6-refactor`, 마지막 커밋 `a2c5a4e3` |
| BO 작업 브랜치 | `feature/side-bo-ui-v7`, 최신 커밋은 `git log`로 확인 |
| 통합 브랜치 | `feature/side-fo-ui`에 v6을 먼저, v7을 다음으로 병합했다. 이전 통합 백업 `backup/side-bo-ui-v7-merge-b1fca22b`에서 독립 관리자 인증과 통합 결과를 반영했다. |
| 병합 기준 | 두 브랜치의 공통 조상은 `c079ab08c2b4b8e6a78929198dcaf0720575b3d1`이다. json-server를 연결한 v5 커밋이다. |
| 버전 운영 | v6.1~v6.4는 하나의 FO 브랜치에서, v7.1~v7.4는 하나의 BO 브랜치에서 단계별로 작업한다. |
| 로컬 파일 | 추적 중인 `db.json`에는 로컬 게시글 변경이 있다. 다른 폴더의 테스트용 bkit 사본도 변경 상태다. 게시판 작업 커밋에서 제외한다. |

v6 FO와 v7 BO의 기능과 기록을 현재 브랜치의 README와 학습 노트에서 함께 확인할 수 있다.

## 무엇을 만들었나

| 버전 | 기능 |
| --- | --- |
| v1~v4 | Node.js 게시판에서 TypeScript, React·Vite를 거쳐 Next.js App Router로 전환했다. 목록은 `/`, 상세는 `/posts/{id}`, JSON API는 `/api/posts` 계열이다. |
| v5 | 메모리 저장소를 json-server 0.17.4와 `db.json`으로 교체했다. `npm run dev`가 Next.js와 json-server를 한 터미널에서 실행한다. |
| v6.1 · `ee65216d` | React Hook Form·Zod를 적용했다. 폼과 API가 검증 규칙을 공유하고, 저장 실패 시 입력값을 유지한다. |
| v6.2 · `400f7c72` | FO에 Tailwind CSS·shadcn/ui를 적용했다. |
| v6.3 · `72b6ed02` | URL 기반 제목 검색, 최신순, 페이지당 5개와 번호형 페이징을 추가했다. 글쓰기 성공 후 검색 조건을 초기화하고 목록 첫 페이지로 돌아온다. |
| v6.4 · `a2c5a4e3` | 회원가입·로그인·로그아웃과 작성자 권한을 추가했다. 비회원은 읽을 수 있고, 회원은 작성하고 자기 글만 수정·삭제할 수 있다. 기존 글은 작성자 미지정으로 표시한다. 로그인 아이디와 공개 표시 이름은 구분한다. |
| v7 준비 · `da80546d`, `c341bbce` | bkit 사용 가이드와 로컬 파일의 Git 제외 규칙을 커밋했다. |
| v7.1 | `/admin`에 읽기 전용 게시글 목록을 만들었다. 제목·작성자·작성일, 제목 검색, 최신순, 페이지당 5개를 제공한다. |
| v7.2 | BO에 MUI Table·TextField·Button·Pagination을 적용했다. 처음·이전·번호·다음·마지막을 제공한다. |
| v7.3 | 작성자 필터, 열 정렬, React Hook Form·Zod와 TanStack Query를 연결했다. |

## 다음 단계의 범위

### v7.3 · 필터·정렬과 React 라이브러리

아래 내용은 구현 범위다. 통합 테스트·타입 검사와 이번 리팩토링의 브라우저 회귀 검증을 통과했다.

- 기존 제목 검색에 **작성자 필터**를 더한다. 초안은 전체·지정됨·미지정이며, 제목·작성자·작성일 열을 누르면 오름차순과 내림차순을 전환한다.
- **필터 → 정렬 → 페이지 분리** 순서로 처리한다. 조건 변경 시 첫 페이지로 돌아가고, 주소 복원과 5개 단위 번호형 페이징을 유지한다.
- **React Hook Form·Zod**로 검색·필터 입력과 검증을 다루고, **TanStack Query**로 검색어·필터·정렬·페이지 조합별 조회 결과를 캐시한다. 구현 방향으로 같은 서버 조회를 쓰는 읽기 전용 `/api/admin/posts`를 논의했다. 이 경로와 화면의 접근 범위를 맞춘다.
- BO에는 MUI와 React Hook Form·Zod·TanStack Query가 설치되어 있다. 세 열짜리 표는 MUI Table을 쓰고, 열 고정이나 일괄 편집 등 요구가 생기면 MUI X Data Grid를 검토한다.
- TanStack Query 선택 기준은 FO·BO 구분보다 브라우저 캐시의 재사용과 갱신 요구다. 같은 페이지를 자주 오가거나 요청이 느리면 목록 캐싱만으로도 쓸 이유가 있다. 현재 FO는 URL과 서버 조회 구조를 쓰고, 북마크 같은 기능이 생기면 FO에서도 검토할 수 있다. [TanStack Query 학습 자료](temp/tanstack-query-guide.md)

### v7.4 이후

아래 단계는 추후 진행할 작업으로 보관한다. 새로운 요청을 먼저 처리하며, 자동으로 착수하지 않는다.

통합된 FO 회원 인증과 BO 관리자 인증의 브라우저 재확인은 완료했다. BO는 FO와 별도 관리자 로그인·세션을 사용하며 관리자 인증 없이 BO API를 직접 요청하면 거부한다.

1. 관리자 게시글 숨김·복구, 공개 상태 필터, 관리자·시간·사유를 남기는 운영 기록은 구현·검증을 완료했다. 최신 결과와 저장소 제약은 위 운영 기능 기록과 notes를 확인한다.
2. 실제 DB와 운영용 인증은 이후 단계에서 선택한다.

## 실행과 마지막 검증

```bash
cd side/board
npm ci
npm run dev
```

`http://localhost:3000/`은 사용자 게시판, `http://localhost:3000/admin`은 개발용 관리자 목록이다. json-server 기본 주소는 `127.0.0.1:3001`이다. 원격 VS Code에서는 3000번을 전달하고, 컨테이너 외부에서 접속해야 하면 `npm run dev -- --hostname 0.0.0.0`으로 실행한다.

- 관리자 화면은 읽기 전용이며 FO 회원과 별도의 관리자 로그인으로 접근한다. 개발 테스트 계정과 환경 변수는 README를 참고한다. IP 제한은 아직 없다.
- v7.2 기준 `npm test`와 `npm run typecheck`가 통과했다. Chromium에서 모바일 표와 50개 글의 번호형 페이징, 검색어 유지, 새로고침, 빈 결과와 운영 빌드의 기본 404를 확인했다. 테스트는 임시 게시글 저장소를 사용했다.

## 작업 방식과 문서

- 앞으로도 **bkit과 Superpowers**를 함께 사용한다. bkit에 계획·설계·검증·완료를 남기고, 버전별 결과는 초보자도 읽을 수 있도록 [notes.md](notes.md)에 정리한다. [bkit 설치·사용 가이드](temp/bkit-guide.md)
- bkit의 `bo-post-list`와 `bo-list-controls`는 로컬 상태에서 완료로 확인했다. 단계별 Markdown은 `docs/01-plan/`~`docs/04-report/`에 있다. bkit 설치 폴더, 스킬 링크, 로컬 MCP 설정, 상태·메모리 JSON, `.board-auth/`는 Git에서 제외한다.
- 설명은 **용어 정의 → 흐름 → 현재 코드나 예시 → 짧은 실습** 순서를 선호한다. 기술 스택은 실제 설치한 도구와 선택 이유를 항목으로 적는다. 새 커밋 메시지는 한글로 작성한다.
- 참고 자료 · [HEROPY Next.js 16 핵심 정리](https://www.heropy.dev/p/n7JHmI), [shadcn/ui Create](https://ui.shadcn.com/create), [shadcn/ui Blocks](https://ui.shadcn.com/blocks), [MUI Table](https://mui.com/material-ui/react-table/), [MUI Pagination](https://mui.com/material-ui/react-pagination/)
