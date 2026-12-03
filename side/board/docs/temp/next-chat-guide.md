# 다음 대화용 · 관리자 화면 구조와 작업 지침

이 문서는 다음 Codex 대화에서 현재 작업을 이해하고 같은 방식으로 이어가기 위한 안내입니다. 전체 버전 이력은 [notes.md](../notes.md), 브랜치와 프로젝트 배경은 [handoff.md](../handoff.md)를 함께 확인합니다. 이 문서의 상태는 작성 시점 기준이므로 먼저 `git status --short --branch`로 실제 상태를 확인하세요.

## 사용자 선호

- 폼은 React Hook Form의 컴포넌트형 `Controller`와 함수형 `useController` 중 재사용하기 좋은 구조를 선호합니다. 현재는 공통 필드에서 `useController`를 사용합니다.
- 컴포넌트와 설정값을 필요한 단위로 분리하고, 반복되는 선택지·표 열은 데이터로 관리합니다. 실제 요구에 맞게 추상화하고 불필요한 클래스나 미사용 필드는 만들지 않습니다.
- 공개 컴포넌트와 중요한 함수에는 사용 목적과 주의점을 설명하는 JSDoc 형식 주석을 적절히 작성합니다.
- Prettier 등 개발 설정을 활용하되 기존 사용자 변경을 덮어쓰거나 전체 파일을 무심코 재포맷하지 않습니다.
- bkit에 계획·설계·분석·보고를 남기고, 버전별 설명은 별도 버전 문서가 아니라 `docs/notes.md`와 README에 기록합니다. 새 커밋 메시지는 한글로 작성하며 사용자의 **commit 요청은 GitHub push까지 포함**합니다.

## 현재 구현

1차 커밋 `f714267c` 위에 Bulletproof React 벤치마킹 2차 리팩토링을 적용하고 사용자 요청으로 커밋 범위를 정리했습니다. 실제 로컬·원격 상태는 `git status --short --branch`로 확인합니다. 이번 단계에서는 bkit 절차가 누락되었으며, 다음 작업부터 착수 시 bkit·Superpowers 적용과 공식 문서·사용자 참고 URL의 근거를 확인합니다. [2차 전후 비교](../notes.md#2026-12-02--2차-리팩토링--bulletproof-react-벤치마킹), [인수인계](../handoff.md#리팩토링-완료와-후속-작업)와 [1차 작업 기록](../notes.md#공급자와-공통-모듈-분리)을 함께 확인합니다.

| 파일                                                                                                   | 역할                                                                 |
| ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| `src/app/admin/(protected)/layout.tsx`, `src/app/admin/provider.tsx`                                   | 서버 인증 후 관리자 범위의 MUI·nuqs·Query 공급자 조합                |
| `src/common/lib/query-client.ts`, `src/common/components/providers/query-provider.tsx`                 | QueryClient 생성·재시도 정책·브라우저 인스턴스 유지·개발용 Devtools  |
| `src/features/admin-posts/components/admin-list.tsx`                                                   | 검색·표·페이지 조합, 조회 상태와 인증 오류 처리                      |
| `src/features/admin-posts/components/admin-post-columns.tsx`, `admin-list.tsx`, `admin-pagination.tsx` | 업무 열·정렬·상세 링크와 공통 표/페이징 조합                         |
| `src/features/admin-posts/components/admin-condition-link.tsx`                                         | 조건별 API prefetch와 nuqs 탐색                                      |
| `src/features/admin-posts/components/admin-search-form.tsx`                                            | 공통 Form·MUI 필드, 조건 제출, 작성자 선택지                         |
| `src/common/components/form/form.tsx`, `form-field.tsx`, `use-schema-form.ts`                          | 공통 제출 잠금·서버 오류·RHF/Zod·HTML 필드 접근성                    |
| `src/common/components/table/data-table.tsx`                                                           | 업무에 독립적인 MUI 행·열·셀 표시                                    |
| `src/common/components/form/form-text-field.tsx`                                                       | `useController`와 MUI를 연결한 재사용 텍스트 필드                    |
| `src/common/components/form/form-text-field.tsx`                                                       | `useController`, MUI 텍스트·선택 필드와 검증 오류 연결               |
| `src/features/admin-posts/model.ts`                                                                    | 조건·결과 타입과 Zod 폼 검증 규칙                                    |
| `src/features/admin-posts/search-params.ts`                                                            | nuqs parser·loader·serializer로 URL 조건 파싱과 주소 생성            |
| `src/features/admin-posts/queries.ts`, `api/posts.ts`                                                  | 조회 키·query options와 응답 검증·HTTP 요청                          |
| `src/features/admin-posts/hooks/use-admin-conditions.ts`                                               | nuqs로 URL 조건 변경과 이력 복원                                     |
| `src/features/admin-posts/components/admin-list.tsx`                                                   | useSuspenseQuery·로딩·오류·인증 경계와 조건별 캐시                   |
| `src/features/admin-posts/server/admin-posts-results.tsx`                                              | 요청별 서버 fetchQuery·dehydrate·HydrationBoundary                   |
| `src/features/admin-posts/server/list-admin-posts.ts`                                                  | 필터 → 정렬 → 페이지 분리 순서의 서버 조회                           |
| `src/domain/auth/server/admin-session.ts`                                                              | FO와 독립된 관리자 세션으로 화면·API 접근 검사                       |
| `src/domain/`                                                                                          | FO/BO 공유 업무 모델·정책·저장소·세션                                |
| `src/config/`                                                                                          | 경로 계약·서버 환경 검증과 비밀 설정 경계                            |
| `src/app/(board)/_components/post-board.tsx`                                                           | 게시글·회원 기능의 서버 화면 조합                                    |
| `src/features/posts/`, `src/features/auth/`                                                            | FO 게시글·회원의 작업별 API·폼·화면 부품                             |
| `src/common/`                                                                                          | 업무에 독립적인 UI·폼·상태 표시·IntentLink·HTTP·서버 요청 유틸리티   |
| `.prettierrc.json`, `.prettierignore`                                                                  | 프로젝트 형식 규칙과 제외 대상                                       |
| `eslint.config.mjs`                                                                                    | Next.js·TypeScript·레이어 의존·내부 순환·클라이언트 서버 import 검사 |

검색 폼은 URL 조건을 초기값으로 사용하고, 제출 시 검색 조건을 주소에 반영하며 1페이지로 이동합니다. 공통 필드는 `FormProvider` 안에서 사용하며 React Hook Form의 필드 값과 오류를 MUI에 연결합니다. 새로운 필드가 필요할 때는 이 패턴을 참고하되 실제 요구를 먼저 확인합니다. 서버에서 조회한 데이터는 TanStack Query, 공유 가능한 검색 조건은 URL이 담당합니다.

공통 영역의 범위와 향후 패키지·서버·CDN 분리 기준은 [공통 코드 가이드](common-guide.md)를 확인합니다. 이 작업은 구조와 유지보수성 개선입니다. 렌더링 속도나 응답 시간 향상을 측정한 것은 아닙니다.

## 참고한 프로젝트

- `shoon0615/pr_psts/frontend`: 기능별 컴포넌트, 공통 폼과 `useController`, Prettier 설정, 경로별 공급자 조합과 loading·error·not-found, query·hook·service 분리. 실험적 Hydration·NextAuth 세션은 복사하지 않고 현재 구조에 맞는 안정 Hydration·서버 쿠키 인증을 유지했습니다.
- `shoon0615/pr_board_fo_ui2`: 게시판 그리드와 열 데이터 분리.
- `shoon0615/docker_project/nextjs/board`: 기능별 폴더와 폼 구성.
- `shoon0615/docker_project/frontend`: Vite 기본 구조. 이번 폼 추상화에 직접 가져올 패턴은 확인하지 못함.
- `alan2207/bulletproof-react/apps/nextjs-app`: 공통 Form·선언형 표·작업별 API·경로/환경 설정·ESLint 경계. 원본은 Next.js 14이므로 현재 설치된 Next.js 16 문서에 맞춰 적용했고 필요하지 않은 전역 상태·패키지는 추가하지 않았습니다.

전체 코드를 복사하지 않고 현재 필요한 패턴만 적용했습니다. 상세한 변경 내용은 [작업 기록](../notes.md#버전별-작업-기록)과 [계획](../01-plan/features/bo-structure.plan.md)·[설계](../02-design/features/bo-structure.design.md)·[검증](../03-analysis/bo-structure.analysis.md)·[보고](../04-report/bo-structure.report.md)를 참고하세요.

## 검증과 남은 일

- 2차 코드의 `npm run typecheck`, `npm run build -- --webpack`, `node --test server.test.mjs`(3개)와 `npm run test:browser` 전체 13개가 통과했습니다. 추가한 의존 경계·환경/응답 계약과 FO 공통 폼의 접근성·이중 제출도 검증합니다. `npm run lint`로 구조 규칙을 검사합니다. 운영 테스트는 사전 빌드와 임시 DB·계정·포트를 사용하고, 개발 테스트는 임시 소스 사본과 Turbopack으로 실행 중인 개발 서버와 충돌을 피합니다.
- `src`의 TypeScript/TSX와 새 테스트·설정 파일은 Prettier 검사를 통과했습니다. 기존 `server.test.mjs` 등에는 형식 차이가 남아 있으며 전체 자동 변경은 하지 않았습니다. `npm run format`은 프로젝트 전체를 수정하므로 실행 전 범위를 확인하세요.
- 브라우저에서 검색·초기화·작성자 필터·정렬·페이지 이동·뒤로 가기·새로고침, prefetch 재사용, 오류 재시도·인증 만료, 모바일 표시와 영역별 404를 확인했습니다. FO 회원가입·로그인·작성·수정·삭제·저장 실패 입력 보존도 확인했습니다.
- 관리자 인증은 FO 회원과 별도의 세션을 사용합니다. 관리자 세션이 없으면 화면은 로그인으로 이동하고 API는 401을 반환합니다.
- 이 환경의 기본 Turbopack 빌드는 자식 프로세스 포트 바인딩 제한으로 완료하지 못했습니다. Webpack 빌드는 실행 권한을 확보한 환경에서 통과했습니다. 기본 `npm test` 전체가 통과했다고 혼동하지 않도록 실제 검증 명령을 기록합니다.
- 패키지 검사에서 기존 개발 의존성 `concurrently`의 하위 `shell-quote`와 관련된 critical 2건이 보고됐습니다. 별도 작업으로 영향과 업데이트를 검토하세요.

## Git과 다음 단계

최신 요청은 운영 기능·디자인 변경을 함께 커밋·push하는 것입니다. 다음 제안은 관리자 조회/운영 권한 세분화이며 아직 구현하지 않았습니다. [최신 커밋 기록과 근거](../notes.md#게시글-운영화면-개선-커밋과-후속-작업)를 먼저 확인하세요. 커밋 전 점검에서 별도 3000번 리스너가 확인되었으며 이번 작업에서는 종료하지 않았습니다. 아래 포트 종료 설명은 디자인 작업 당시 기록입니다.

FO·BO 디자인도 사용자 승인으로 적용했습니다. 공통 Card·PageShell·StatusPage와 BO AdminShell/split 로그인, 본문·운영·이력 카드, 모바일 내비게이션과 표 가로 스크롤을 추가했습니다. 코드와 검증 결과의 기준은 [디자인 기록](../notes.md#fobo-화면-디자인-개선)입니다. 로그인·조회·권한·운영 변경 API는 유지하며 관리자 공개 가입이나 미구현 메뉴는 만들지 않습니다. 3000번 포트는 종료 상태를 유지합니다. 사용자 요청으로 디자인과 운영 기능을 함께 커밋·push 범위에 포함합니다. 실제 상태는 Git 기록으로 확인합니다.

현재 추가 작업은 관리자 게시글 숨김·복구·공개 상태 필터·운영 기록입니다. BO 상세의 RHF 폼이 관리자 전용 변경 API를 호출하며 FO 조회는 숨김 글과 운영 정보를 제외합니다. 승인 정책·실제 검증·bkit 경로 검사 제약은 [notes의 운영 기능 기록](../notes.md#관리자-게시글-숨김복구)을 확인합니다. 이 기능은 사용자 요청으로 디자인 변경과 같은 커밋 범위에 포함합니다. 기존 관리자 세션에 처리자 이름이 없으면 변경 전에 재로그인해야 합니다.

관리자 구조 개선과 `README.md`의 버전 기록은 Git 기록에서 확인합니다. `db.json`과 다른 폴더의 bkit 테스트 사본은 기존 사용자 작업이므로 임의로 되돌리거나 커밋에 포함하지 않습니다. 커밋은 사용자가 요청한 경우 변경 범위를 확인해 진행합니다.

v6 FO와 v7 BO는 `feature/side-fo-ui`에 통합되어 있습니다. 1·2차 리팩토링 후 관리자 게시글 숨김·복구, 공개 상태 필터와 운영 기록의 구현·검증까지 마쳤으며 사용자 요청으로 이번 운영 기능과 디자인 개선을 함께 커밋 범위로 정리합니다. 실제 DB·운영 인증과 장기 감사 기록 보관은 이후 단계이며 별도 요청 시 착수합니다. 관리자 계정 설정은 [README](../../README.md)를 참고하세요.
