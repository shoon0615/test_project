# v10 · 마무리 설계와 결정

## 목표와 선택

현재 Next.js의 화면·Route Handler·기존 자체 세션을 유지하고 Prisma/Supabase 저장소로 첫 배포를 마칩니다. 사용자가 승인한 권장안은 Vercel + Supabase입니다. Docker/VPS 운영은 서버 관리 범위가 커지므로 이번에는 Docker를 격리 DB 검사와 재현에 사용하고 후속 NestJS 학습에 보존합니다.

## 범위와 책임

- `.github/ISSUE_TEMPLATE/board-*.yml`: 게시판 작업/버그의 목표·재현·완료 조건. `PULL_REQUEST_TEMPLATE/board.md`: 관련 작업·범위·검증·배포 영향. 다른 프로젝트의 템플릿 사용을 막지 않습니다.
- `docs/releases/v10-guide.md`: 마무리 순서와 완료 상태의 원본. Wiki는 이 문서와 README·샘플·구조/테스트 문서의 안내 페이지로 사용하며 중복 본문은 늘리지 않습니다.
- CI는 루트 `.github/workflows`에 두되 `side/board`를 working-directory로 지정합니다. 실제 운영 DB·회원/세션 원본·로컬 환경 파일 없이 검사합니다. 앱 빌드와 DB 검사를 분리하되 DB HTTP 검사는 검증된 같은 빌드를 사용합니다.
- Vercel은 계정/프로젝트를 조회한 뒤 대상 root·브랜치·환경을 명시합니다. 기본 main에는 앱이 없으므로 자동 추정하지 않습니다. CA 파일의 로컬 절대 경로는 그대로 배포할 수 없어 Production의 `BOARD_DATABASE_CA` PEM 값을 pg에 전달합니다. URL의 `verify-full` 확인 뒤 URL SSL 옵션의 덮어쓰기를 제거하고 `rejectUnauthorized: true`를 적용합니다. 로컬 파일 방식은 유지합니다.
- 로그인 제한은 HTTP 429/Retry-After와 반복 요청·정상 인증·분산 저장 계약을 테스트합니다. 로그는 이벤트명·HTTP 상태·요청 추적 정보를 중심으로 하고 비밀번호·쿠키·DB 주소·게시글 본문은 남기지 않습니다.
- 코드 롤백과 DB migration/복원을 구분합니다. 운영 DB 전체 복원은 데이터 손실·중단이 있으므로 절차를 준비하고 격리 DB에서 연습하며 자동으로 실제 DB를 되돌리지 않습니다.

## 검증과 현재 외부 조건

설정 파일은 문법과 실제 GitHub Actions 실행으로 확인합니다. 런타임 변경은 TDD와 기존 HTTP·브라우저·DB 회귀를 확인합니다. Wiki는 기존 문서와 링크를 보존한 Git 변경으로 검토합니다.

착수 시 GitHub Issue 생성은 연결 앱 권한 부족(403), Vercel 조회는 인증 재요청이 반복됩니다. 사용자에게 연결 권한 확인을 요청했고 로컬 작업은 계속합니다. GitHub Wiki는 읽을 수 있으며 초기화되어 있습니다. 로컬 네트워크 bind는 EPERM이므로 빌드/서버 검증은 원격 CI 결과로 함께 확인합니다. 이 상태는 성공으로 간주하지 않습니다.
