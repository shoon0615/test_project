# v10 · 기본 게시판 첫 배포와 운영 준비

사용자는 v10.1~v10.5 브리핑을 승인하고 진행을 요청했습니다. 기본 게시판의 기능을 늘리기보다 실행·검증·배포·장애 확인·복구를 갖춥니다. 기존 GitHub 저장소와 Supabase DB를 사용하고 배포 권장안은 Vercel입니다.

| 단계  | 작업                                       | 완료 조건                                  |
| ----- | ------------------------------------------ | ------------------------------------------ |
| v10.1 | Issue/PR 템플릿·작업 목록·Wiki 안내        | 신규 개발자가 작업 범위와 실행 문서를 찾음 |
| v10.2 | Actions CI·빌드·HTTP/브라우저/격리 DB 검증 | 사용자 데이터 없이 같은 커밋을 재현 검증   |
| v10.3 | Vercel 연결·환경 분리·외부 HTTPS 검증      | 대상 커밋과 배포 URL의 핵심 기능 확인      |
| v10.4 | 로그인 제한·기본 로그/상태·복구 절차       | 실패를 감지하고 복구할 수 있음             |
| v10.5 | 문서 점검·버전 태그·Release                | 배포·검증·제한·후속 계획이 기록됨          |

## 실행 순서

1. `feature/side-release-v10.1`: 게시판 전용 Issue/PR 템플릿과 마무리 가이드, 기존 Wiki에 별도 게시판 안내 추가. 기존 Wiki 페이지를 덮어쓰지 않습니다. Issue 생성 권한이 없으면 초안을 남기고 연결 권한을 요청합니다.
2. `feature/side-ci-v10.2`: `.github/workflows/board-ci.yml`에서 게시판 경로만 검사합니다. Node/npm 설치 → 타입·lint·Vitest → 운영 빌드 → HTTP/Playwright → 임시 PostgreSQL 검사. 원격 Actions 결과를 확인하고 실패 시 원인을 분리합니다.
3. 배포 연결이 확인되면 `side/board`와 `feature/side-fo-ui`를 명시하여 Vercel 프로젝트를 구성합니다. 운영 DB/비밀은 서버 환경에만 공급하고 Preview에서 운영 DB 쓰기를 허용하지 않습니다.
4. 운영 변경은 실패 테스트부터 작성하고 기존 공개/관리자 인증·CRUD 회귀를 검증합니다. 분산 서버의 로그인 제한을 프로세스 메모리만으로 구현하지 않습니다.
5. 외부 핵심 흐름과 백업/롤백 확인 뒤 첫 Release를 작성합니다. 확인하지 못한 단계는 완료로 표시하지 않습니다.

버전별 브랜치 → 커밋 → `feature/side-fo-ui`에 no-ff 병합 → push → 병합된 브랜치 정리 순서를 따릅니다. 사용자 `db.json`·외부 bkit 사본·로컬 비밀은 제외합니다. Spring Boot/PostgreSQL → Docker PostgreSQL/NestJS 후속 요구는 유지합니다.

## 남은 v10 작업의 확정 흐름

사용자 수정 지시: v10.1~v10.3의 기존 병합 이력은 보존하되, 남은 변경은 `feature/side-release-v10` 하나에서 세부 버전별로 커밋·push합니다. v10 전체 완료 전 통합 브랜치에 중간 병합하지 않습니다. 검증 → 운영 준비 → 문서/Release 준비 → 최종 no-ff 병합 순서입니다.

## 운영·개발 브랜치 전환 (최종 사용자 지시)

main=운영, dev=개발 통합으로 확정합니다. dev에는 Create a merge commit, main에는 Squash and merge를 사용합니다. 기존 main→dev→side-fo-ui 이력을 보존해 v10 최종 병합 후 side-fo-ui→dev→main으로 승격하고, main의 squash 커밋을 dev에 merge commit으로 다시 동기화합니다. 기존 사용자 dev 커밋은 보존합니다. CI는 main/dev push와 PR을 지원하고 Vercel의 Production 추적 main은 유지합니다. 자세한 절차는 releases/ci-guide.md에 기록합니다.
