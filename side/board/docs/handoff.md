# 게시판 인수인계 · v7.2까지

## 다음 채팅에서 먼저 확인할 것

- 작업 폴더는 `side/board/`, 현재 브랜치는 `feature/side-bo-ui-v7`이다.
- **v7.1과 v7.2의 코드·문서는 구현하고 검증했다.** 다음 작업 전에 `git status --short --branch`로 로컬 변경을 확인한다.
- 다음 구현은 **v7.3 · 관리자 목록의 필터, 열 정렬, 조회 라이브러리**다. v6 병합과 관리자 권한은 **v7.4**에 진행하기로 했다.
- **json-server는 프로젝트를 먼저 완성하기 위한 임시 저장소**다. 실제 DB와 운영용 인증은 관리자 흐름을 완성한 뒤 검토한다. SQLite는 이전 대화에서 생략하기로 했다.

## 브랜치와 현재 상태

| 항목 | 기준 |
| --- | --- |
| FO 작업 브랜치 | `feature/side-fo-ui-v6-refactor`, 마지막 커밋 `a2c5a4e3` |
| BO 작업 브랜치 | `feature/side-bo-ui-v7`, 최신 커밋은 `git log`로 확인 |
| 병합 테스트 기준 | 두 브랜치의 공통 조상은 `c079ab08c2b4b8e6a78929198dcaf0720575b3d1`이다. json-server를 연결한 v5 커밋이다. 사용자가 두 흐름의 Git 병합을 실습하려고 이 시작점을 선택했다. |
| 버전 운영 | v6.1~v6.4는 하나의 FO 브랜치에서, v7.1~v7.4는 하나의 BO 브랜치에서 단계별로 작업한다. |
| 로컬 파일 | 추적 중인 `db.json`에는 로컬 게시글 변경이 있다. 다른 폴더의 테스트용 bkit 사본도 변경 상태다. 게시판 작업 커밋에서 제외한다. `docs/tanstack-query-guide.md`는 별도의 미추적 학습 문서다. |

v7은 아직 v6과 병합하지 않았다. 현재 체크아웃에서 보이는 FO는 v5 기준이다. v6의 README와 학습 노트는 FO 브랜치에서 확인할 수 있고, BO의 최신 진행 상황은 아래 단계별 문서에 있다.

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
| v7.1 | `/admin`에 읽기 전용 게시글 목록을 만들었다. 제목·작성자·작성일, 제목 검색, 최신순, 페이지당 5개를 제공한다. [쉬운 작업 정리](v7.1-bo-post-list.md) |
| v7.2 | BO에 MUI Table·TextField·Button·Pagination을 적용했다. 처음·이전·번호·다음·마지막을 제공하며 10페이지의 첫 화면은 `« ‹ 1 2 … 9 10 › »` 형태다. [쉬운 작업 정리](v7.2-bo-list-ui.md) |

## 다음 단계의 범위

### v7.3 · 필터·정렬과 React 라이브러리

- 기존 제목 검색에 **작성자 필터**를 더한다. 초안은 전체·지정됨·미지정이며, 제목·작성자·작성일 열을 누르면 오름차순과 내림차순을 전환한다.
- **필터 → 정렬 → 페이지 분리** 순서로 처리한다. 조건 변경 시 첫 페이지로 돌아가고, 주소 복원과 5개 단위 번호형 페이징을 유지한다.
- **React Hook Form·Zod**로 검색·필터 입력과 검증을 다루고, **TanStack Query**로 검색어·필터·정렬·페이지 조합별 조회 결과를 캐시한다. 구현 방향으로 같은 서버 조회를 쓰는 읽기 전용 `/api/admin/posts`를 논의했다. 이 경로와 화면의 접근 범위를 맞춘다.
- 현재 BO에는 **MUI만 설치**되어 있다. v7.3에서 React Hook Form·Zod·TanStack Query를 연결한다. 세 열짜리 표는 MUI Table을 우선 쓰고, 열 고정이나 일괄 편집 등 요구가 생기면 MUI X Data Grid를 검토한다.
- TanStack Query 선택 기준은 FO·BO 구분보다 브라우저 캐시의 재사용과 갱신 요구다. 같은 페이지를 자주 오가거나 요청이 느리면 목록 캐싱만으로도 쓸 이유가 있다. 현재 FO는 URL과 서버 조회 구조를 쓰고, 북마크 같은 기능이 생기면 FO에서도 검토할 수 있다. [TanStack Query 학습 자료](tanstack-query-guide.md)

### v7.4 이후

1. v6 병합을 검증하고 v6.4의 회원 세션과 관리자 권한을 연결한다. 비회원·일반 회원이 BO 주소나 API를 직접 요청했을 때도 서버에서 접근을 제한하는지 확인한다.
2. 이후 관리자 게시글 숨김·복구, 공개 상태 필터, 관리자·시간·사유를 남기는 운영 기록을 진행한다. 숨긴 글은 FO 목록·검색·상세에서 보이지 않아야 한다.
3. 실제 DB와 운영용 인증은 이후 단계에서 선택한다.

## 실행과 마지막 검증

```bash
cd side/board
npm ci
npm run dev
```

`http://localhost:3000/`은 사용자 게시판, `http://localhost:3000/admin`은 개발용 관리자 목록이다. json-server 기본 주소는 `127.0.0.1:3001`이다. 원격 VS Code에서는 3000번을 전달하고, 컨테이너 외부에서 접속해야 하면 `npm run dev -- --hostname 0.0.0.0`으로 실행한다.

- 현재 관리자 화면은 읽기 전용 미리보기다. 개발 모드에서 열리며, 운영 빌드를 기본 설정으로 실행하면 `/admin`은 404를 반환한다. 로컬 빌드 테스트에서는 `BOARD_BO_PREVIEW=1`로 명시적으로 열 수 있다.
- v7.2 기준 `npm test`와 `npm run typecheck`가 통과했다. Chromium에서 모바일 표와 50개 글의 번호형 페이징, 검색어 유지, 새로고침, 빈 결과와 운영 빌드의 기본 404를 확인했다. 테스트는 임시 게시글 저장소를 사용했다.

## 작업 방식과 문서

- 앞으로도 **bkit과 Superpowers**를 함께 사용한다. bkit에 계획·설계·검증·완료를 남기고, 결과를 **개발자가 아닌 초보자도 읽을 수 있는 별도 Markdown**으로 짧게 정리한다. [bkit 설치·사용 가이드](bkit-guide.md)
- bkit의 `bo-post-list`와 `bo-list-controls`는 로컬 상태에서 완료로 확인했다. 단계별 Markdown은 `docs/01-plan/`~`docs/04-report/`에 있다. bkit 설치 폴더, 스킬 링크, 로컬 MCP 설정, 상태·메모리 JSON, `.board-auth/`는 Git에서 제외한다.
- 설명은 **용어 정의 → 흐름 → 현재 코드나 예시 → 짧은 실습** 순서를 선호한다. 기술 스택은 실제 설치한 도구와 선택 이유를 항목으로 적는다. 새 커밋 메시지는 한글로 작성한다.
- 참고 자료 · [HEROPY Next.js 16 핵심 정리](https://www.heropy.dev/p/n7JHmI), [shadcn/ui Create](https://ui.shadcn.com/create), [shadcn/ui Blocks](https://ui.shadcn.com/blocks), [MUI Table](https://mui.com/material-ui/react-table/), [MUI Pagination](https://mui.com/material-ui/react-pagination/)
