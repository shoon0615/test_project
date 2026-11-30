# 다음 대화용 · 관리자 화면 구조와 작업 지침

이 문서는 다음 Codex 대화에서 현재 작업을 이해하고 같은 방식으로 이어가기 위한 안내입니다. 전체 버전 이력은 [notes.md](notes.md), 브랜치와 프로젝트 배경은 [handoff.md](handoff.md)를 함께 확인합니다. 이 문서의 상태는 작성 시점 기준이므로 먼저 `git status --short --branch`로 실제 상태를 확인하세요.

## 사용자 선호

- 폼은 React Hook Form의 컴포넌트형 `Controller`와 함수형 `useController` 중 재사용하기 좋은 구조를 선호합니다. 현재는 공통 필드에서 `useController`를 사용합니다.
- 컴포넌트와 설정값을 필요한 단위로 분리하고, 반복되는 선택지·표 열은 데이터로 관리합니다. 실제 요구에 맞게 추상화하고 불필요한 클래스나 미사용 필드는 만들지 않습니다.
- 공개 컴포넌트와 중요한 함수에는 사용 목적과 주의점을 설명하는 JSDoc 형식 주석을 적절히 작성합니다.
- Prettier 등 개발 설정을 활용하되 기존 사용자 변경을 덮어쓰거나 전체 파일을 무심코 재포맷하지 않습니다.
- bkit에 계획·설계·분석·보고를 남기고, 버전별 설명은 별도 버전 문서가 아니라 `docs/notes.md`에 기록합니다. 새 커밋 메시지는 한글로 작성합니다.

## 현재 구현

| 파일 | 역할 |
| --- | --- |
| `src/features/admin-posts/components/admin-list.tsx` | 관리자 목록, 정렬·페이징과 열 정의 |
| `src/features/admin-posts/components/admin-search-form.tsx` | 검색 폼의 `FormProvider`, 조건 제출, 작성자 선택지 |
| `src/common/components/form/form-text-field.tsx` | `useController`와 MUI를 연결한 재사용 텍스트 필드 |
| `src/common/components/form/form-select-field.tsx` | `useController`, 선택지, MUI를 연결한 재사용 선택 필드 |
| `src/features/admin-posts/query.ts` | Zod 검증 규칙, URL 조건 파싱과 주소 생성 |
| `src/features/admin-posts/hooks/use-admin-posts.ts` | 조건별 브라우저 조회와 TanStack Query 캐시 |
| `src/features/admin-posts/server/list-admin-posts.ts` | 필터 → 정렬 → 페이지 분리 순서의 서버 조회 |
| `src/features/admin-posts/server/preview-access.ts` | 관리자 화면·API의 개발용 미리보기 조건 |
| `.prettierrc.json`, `.prettierignore` | 프로젝트 형식 규칙과 제외 대상 |

검색 폼은 URL 조건을 초기값으로 사용하고, 제출 시 검색 조건을 주소에 반영하며 1페이지로 이동합니다. 공통 필드는 `FormProvider` 안에서 사용하며 React Hook Form의 필드 값과 오류를 MUI에 연결합니다. 새로운 필드가 필요할 때는 이 패턴을 참고하되 실제 요구를 먼저 확인합니다. 서버에서 조회한 데이터는 TanStack Query, 공유 가능한 검색 조건은 URL이 담당합니다.

공통 영역의 범위와 향후 패키지·서버·CDN 분리 기준은 [공통 코드 가이드](common-guide.md)를 확인합니다. 이 작업은 구조와 유지보수성 개선입니다. 렌더링 속도나 응답 시간 향상을 측정한 것은 아닙니다.

## 참고한 프로젝트

- `shoon0615/pr_psts/frontend`: 기능별 컴포넌트, 공통 폼과 `useController`, Prettier 설정.
- `shoon0615/pr_board_fo_ui2`: 게시판 그리드와 열 데이터 분리.
- `shoon0615/docker_project/nextjs/board`: 기능별 폴더와 폼 구성.
- `shoon0615/docker_project/frontend`: Vite 기본 구조. 이번 폼 추상화에 직접 가져올 패턴은 확인하지 못함.

전체 코드를 복사하지 않고 현재 필요한 패턴만 적용했습니다. 상세한 변경 내용은 [작업 기록](notes.md#버전별-작업-기록)과 [계획](01-plan/features/bo-structure.plan.md)·[설계](02-design/features/bo-structure.design.md)·[검증](03-analysis/bo-structure.analysis.md)·[보고](04-report/bo-structure.report.md)를 참고하세요.

## 검증과 남은 일

- 작성 시점에 `npm run typecheck`와 `npm test`가 통과했습니다. 통합 테스트는 서버 렌더링과 API를 확인합니다.
- 새 폼 파일은 Prettier 검사를 통과했습니다. `npm run format:check`는 기존 파일 30개의 형식 차이로 실패했으며, 전체 자동 변경은 하지 않았습니다. `npm run format`은 프로젝트 전체를 수정하므로 실행 전 범위와 기존 변경을 확인하세요.
- 브라우저에서 검색어 입력, 작성자 선택, 검색·초기화, 200자 초과 오류, 새로고침과 화면 너비별 표시를 확인해야 합니다.
- 통합 테스트는 미리보기 허용 환경을 사용합니다. 운영 기본 설정에서 관리자 목록·상세·API가 직접 요청에도 404를 반환하는지 다시 확인해야 합니다. 미리보기 조건 통일은 인증·관리자 권한을 구현한 것이 아닙니다.
- 이 환경에서 Next.js 빌드가 TypeScript 자식 프로세스 실행 제한으로 실패할 수 있었습니다. 직접 `tsc`는 정상인데 빌드가 `--showConfig` 파싱 오류를 내면 샌드박스 제한 여부를 확인하세요. 이전에는 권한을 확장한 `npm test`가 통과했습니다.
- 패키지 검사에서 기존 개발 의존성 `concurrently`의 하위 `shell-quote`와 관련된 critical 2건이 보고됐습니다. 별도 작업으로 영향과 업데이트를 검토하세요.

## Git과 다음 단계

관리자 구조 개선과 `README.md`의 버전 기록은 Git 기록에서 확인합니다. `db.json`, 미추적 `docs/tanstack-query-guide.md`, 다른 폴더의 bkit 테스트 사본은 기존 사용자 작업이므로 임의로 되돌리거나 커밋에 포함하지 않습니다. 커밋은 사용자가 요청한 경우 변경 범위를 확인해 진행합니다.

구조 개선 검증 이후 예정된 v7.4는 FO 브랜치 `feature/side-fo-ui-v6-refactor` 병합과 관리자 권한 연결입니다. 비회원·일반 회원의 관리자 화면과 API 직접 요청도 서버에서 제한해야 합니다. 현재 관리자 화면은 개발용 미리보기이며 실제 DB와 운영 인증은 이후 단계입니다.
