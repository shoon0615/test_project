# 다음 context 인수인계 · v10 완료 → v11 API 연결

기록일: 2026-12-03. 다음 대화에서는 이 문서와 `git status --short --branch`를 먼저 확인합니다. 이 문서는 오래된 v7.4 인수인계를 현재 상태로 교체한 것입니다.

현재 작업 트리의 프로젝트 경로는 `board/`이며 Next.js 앱은 `board/ui/`, 문서는 `board/docs/`, 후속 API 위치는 `board/api/`입니다. 운영 main의 기존 배포 경로는 아래 기록처럼 `side/board`이며, 운영 반영 시 별도 경로 변경이 필요합니다.

## 사용자와 확정한 다음 단계

- **v11: Java + Spring Boot + PostgreSQL API 서버 연결.** 기존 게시판 UI를 활용해 다른 백엔드와 연결하는 경험을 쌓습니다.
- 사용자가 새 작업 브랜치를 **side-fo-api**로 지정했습니다. 기존 명명 규칙에 맞춘 전체 이름은 **`feature/side-fo-api`**로 기록합니다. `feature/side-fo-ui`를 다시 만들지 않습니다.
- 현재는 `dev`이며 새 브랜치 생성과 v11 구현은 아직 시작하지 않았습니다. 다음 구현 착수 시 최신 `dev`에서 새 브랜치를 만듭니다.
- **v12 후속 목표: Docker PostgreSQL + NestJS API 서버 연결.** v11이 성공해도 이 계획을 삭제하거나 완료로 처리하지 않습니다.
- 당분간 목표는 Spring Boot와 NestJS API를 게시판에 연결하고 검증하는 것입니다. 커밋 시 dev·main 병합이나 배포는 진행하지 않습니다.
- 기존 기록 형식을 참고해 README와 notes에 버전별로 진행·검증을 기록하고, GitHub Issues와 Wiki도 작업과 병행해 갱신합니다.
- v9의 Prisma + Supabase PostgreSQL 연결은 완료됐습니다. Supabase는 DB 호스팅이며 현재 앱 인증은 Next.js 자체 세션입니다. Supabase Auth를 사용 중인 것으로 설명하지 않습니다.

## v11에서 먼저 할 일

1. bkit·Superpowers 절차와 현재 코드·로컬 실행 환경을 확인합니다. 기존 계획·설계 문서 형식을 활용합니다.
2. Spring Boot 서버 위치·실행 방법, 별도 개발 PostgreSQL, API 계약과 인증 책임을 설계합니다. Java·Spring 버전, JWT 사용, 운영 배포 방식 등은 아직 확정하지 않았습니다.
3. 우선 게시글 목록·상세의 읽기 API를 연결하고 기존 UI와 검색·페이징 응답이 맞는지 확인하는 방향을 제안했습니다.
4. 이후 회원·세션·인가, 작성·수정·삭제, 관리자 기능 순으로 확대합니다. 인증 책임과 쿠키 전달 방식을 먼저 정하고 기존 권한 검사를 유지합니다.
5. 단계별 테스트와 README·notes를 갱신합니다. 여러 API 주소를 화면에 하드코딩하지 않고 서버 설정·접근 계층의 책임을 정리합니다.

위 순서는 다음 설계의 출발점입니다. 운영 DB 재사용·변경, 인증 방식 변경이나 새 서버 배포가 이미 결정됐다는 뜻은 아닙니다. 우선 별도 개발 DB에서 검증하며 기존 운영 게시판을 유지합니다.

## Git 규칙과 현재 기준점

| 대상 | 역할과 병합 방법 |
| --- | --- |
| `main` | 운영. 버전 완료 시 **Squash and merge**, 배포 단위 한 커밋 |
| `dev` | 개발 통합. **Create a merge commit**, 세부 타임라인 보존 |
| `feature/side-fo-api` | v11 전체 작업. v11.1·v11.2 등은 이 브랜치 안의 커밋으로 진행 |

큰 버전마다 작업 브랜치 하나를 사용하는 것이 기존 기준입니다. dev·main 병합과 배포는 당분간 보류하며, 추후 진행할 때 위 병합 방식을 적용합니다. 기존 이력을 재작성하거나 force push하지 않습니다. 커밋 요청에는 작업 브랜치의 원격 push도 포함하며 커밋 메시지는 한글을 사용합니다.

기록 시점 기준:

- main: `1962ab7c` — `release: board v10.0.0 운영 배포 (#10)`.
- dev: `f9d74012` — main의 v10 squash 커밋을 dev에 역병합. main과 dev의 파일 내용은 동일합니다.
- PR #9는 dev 통합 merge, PR #10은 main 운영 squash입니다.
- `board-v10.0.0` 태그와 [Release](https://github.com/shoon0615/test_project/releases/tag/board-v10.0.0)가 발행됐습니다.
- main/dev는 삭제·force push 방지 설정이 있습니다. 완료한 side-fo-ui·v10 작업 브랜치는 삭제됐습니다.

## v10 완료 상태와 검증 근거

운영 주소: **https://side-board.vercel.app**. 배포가 이미 완료됐으며 Vercel이 main을 추적합니다.

- Vercel 프로젝트: `side-board`, 팀 `shoon0615s-projects`, 앱 root `side/board`.
- 최종 운영 배포: `dpl_6AX875KTecEvKxGYzuFWsiPs1Nmm`, main `1962ab7c`, READY를 확인했습니다.
- [main CI](https://github.com/shoon0615/test_project/actions/runs/47100546588): 타입·lint·빌드, Vitest 63 + HTTP 4 + Playwright 25 + DB 13 = **105개 통과**, 별도 임시 DB 백업·복원도 확인했습니다.
- 실제 운영 브라우저에서 회원 가입·글 작성/수정·세션 유지·타인 변경 차단·로그아웃/재로그인·삭제, 관리자 로그인·검색·페이지 보정·숨김·복구·로그아웃을 확인했습니다. 검증용 데이터는 정리했습니다.
- health API, 인증 요청 제한과 관련 DB migration을 운영에 반영했습니다. Issue #4~#8은 완료 근거와 함께 닫았습니다.
- [Wiki](https://github.com/shoon0615/test_project/wiki/Board-Overview)도 현재 브랜치 정책으로 갱신했습니다.

이는 기록 시점의 검증 결과입니다. 다음 context에서 새 코드를 수정한 뒤에는 해당 변경을 다시 검증해야 합니다.

## 남아 있는 운영 한계

- 운영 백업 예약·PITR 활성화·외부 장애 알림·독립 Preview DB는 설정 완료 상태가 아닙니다.
- `verify:deployment`는 관리자 환경 변수가 없으면 PENDING을 출력해도 종료 코드가 0입니다. 종료 코드만 보고 관리자 검증까지 완료됐다고 판단하지 않습니다. 최종 v10 검증에서는 관리자 항목도 실제 PASS했습니다.
- Preview 자동 배포는 꺼져 있으며 운영 DB 환경 변수를 Preview에 넣지 않았습니다.

## 코드와 문서 읽는 순서

1. [README](../README.md): 실행·기술·현재 폴더 구조.
2. [notes](notes.md): 버전별 변경과 학습 기록. 과거 진행 중 기록보다 최신 v10.5·Release를 우선합니다.
3. [CI·브랜치](releases/ci-guide.md), [배포](releases/deploy-guide.md), [운영·복구](releases/operations-guide.md).
4. `src/config/server.ts`, `src/common/server/database.ts`, `src/domain/posts`, `src/domain/auth`, `src/app/api`: 설정·DB·업무·HTTP 경계.
5. [샘플 가이드](temp/sample-guide.md): 처음 온 개발자용 간단한 코드·테스트.

기존 학습 자료는 `docs/temp/`에 있습니다. 문서는 초보자가 이해하기 쉽게 핵심·흐름·게시판 예시 중심으로 짧게 작성합니다. 사용자는 [Bulletproof React 구조](https://github.com/alan2207/bulletproof-react/tree/master/apps/nextjs-app/src)와 [HEROPY 글](https://www.heropy.dev/p/bCffI2)의 직관적인 설명을 선호합니다.

## 작업 방식과 보존 사항

- bkit과 Superpowers를 활용합니다. bkit의 계획·설계·검증·완료 기록을 남기며, 하지 않은 절차를 했다고 기록하지 않습니다. [bkit 안내](temp/bkit-guide.md).
- 테스트는 TDD를 적용하고 Vitest·RTL·MSW·Playwright를 역할에 맞게 사용합니다. **Jest는 추가하지 않습니다.** Prisma의 실제 DB 제약·트랜잭션은 HTTP 모킹으로 대체하지 않습니다.
- 공통 Suspense·Error Boundary·QueryErrorResetBoundary, 모듈 재사용과 의존 방향을 유지합니다. 불필요한 상태·하드코딩·파일 분리를 줄이고 중요한 의도에 주석을 남깁니다.
- 사용자 변경 `board/ui/db.json`과 게시판 밖 `frontend/test/bkit_temp/.bkit-codex`는 보존합니다. 기록 시점에 미커밋 상태이며 임의로 초기화하거나 커밋하지 않습니다.
- `.env*`, `.certs/`, 관리자 자격 증명, DB 주소·비밀번호, 로컬 인증·bkit 상태는 출력하거나 Git에 넣지 않습니다. 기존 로컬 env·공개 CA 파일은 사용자가 설정했습니다.
- Production 환경 변수는 BOARD_STORAGE, DATABASE_URL, BOARD_DATABASE_CA, BOARD_ADMIN_USER, BOARD_ADMIN_PASSWORD입니다. 모두 서버용이며 비밀 값을 NEXT_PUBLIC으로 공개하지 않습니다. DB TLS 인증서·호스트 검증을 유지합니다.
- GitHub 앱 쓰기가 403이었던 작업은 인증된 `gh` CLI로 처리했습니다. Vercel 연결은 복구돼 배포 확인까지 완료했습니다. 같은 인증 요청을 근거 없이 반복하지 않습니다.

## 다음 context에서 전달할 문장

> board/docs/handoff.md를 먼저 읽어줘. v10은 운영 배포·Release까지 완료했고, 다음은 v11 Java + Spring Boot + 별도 개발 PostgreSQL API 연결이야. 최신 dev에서 feature/side-fo-api를 만들어 설계부터 진행해줘. v11.x는 같은 브랜치에서 진행하고 v12 Docker PostgreSQL + NestJS 계획도 유지해줘. 버전별 README·notes와 GitHub Issues·Wiki를 함께 갱신하고, 당분간 dev·main 병합과 배포는 하지 마.
