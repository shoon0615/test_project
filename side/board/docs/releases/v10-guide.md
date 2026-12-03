# v10 · 기본 게시판 마무리

**완료 기준은 첫 배포 + 자동 검사 + 핵심 동작 확인 + 오류/복구 안내입니다.** 기능 학습 버전과 실제 배포 상태를 구분합니다.

## 진행 상태

| 단계  | 작업                               | 상태                          |
| ----- | ---------------------------------- | ----------------------------- |
| v10.1 | Issues·PR 템플릿·Wiki 진입점       | 완료 · Issue #4               |
| v10.2 | GitHub Actions·운영 빌드·회귀 검사 | 완료 · Issue #5               |
| v10.3 | Vercel + Supabase 배포             | 운영 전체 검증 완료           |
| v10.4 | 로그인 제한·오류 확인·백업/복구    | 기본 운영 기능 배포·검증 완료 |
| v10.5 | 문서 점검·태그·Release             | Release 링크에서 확인         |

## 등록할 작업과 완료 조건

### v10.1 · 협업·문서

- [x] 게시판 작업/버그 Issue form과 PR 템플릿 준비
- [x] GitHub에 v10 단계별 Issue 등록: [#4~#8](https://github.com/shoon0615/test_project/issues?q=is%3Aissue+v10)
- [x] 기존 Wiki에 [게시판 전용 안내](https://github.com/shoon0615/test_project/wiki/Board-Overview) 추가
- [x] README·notes에 진입점과 결과 기록

### v10.2 · CI

- [x] 게시판 변경과 PR에 타입·lint·Vitest 자동 검사
- [x] 깨끗한 환경에서 운영 빌드·HTTP·Playwright 검사
- [x] Docker 임시 PostgreSQL로 migration·권한·DB 회귀 검사
- [x] 실패 로그·테스트 trace 보존과 최종 성공 커밋 확인

[CI 사용 안내](ci-guide.md) · [성공 실행](https://github.com/shoon0615/test_project/actions/runs/47069347802), 커밋 `2eeda519`: Vitest 50·HTTP 3·Playwright 25·DB 12개 통과. 실패 자료 보존 설정을 포함하며 이번 성공 실행에서는 업로드가 생략됐습니다.

### v10.3 · 배포

[배포 설정 안내](deploy-guide.md) · Vercel `side-board` 프로젝트를 만들고 저장소·root·Node 22·서울 지역을 설정했습니다. Production 변수 5개 등록과 실제 DB 조회를 확인했습니다. 운영 회원·게시글 브라우저 검증은 통과했습니다. Production은 main을 추적합니다. 실제 관리자 변경 흐름까지 확인했고 dev/main 승격을 진행합니다.

- [x] root=`side/board` 명시
- [x] 자동 Production 추적 브랜치=`main` 확인(사용자 대시보드 확인)
- [x] `BOARD_STORAGE=postgres`·운영 DB·TLS 연결 확인. 관리자 변수 등록 확인(실제 로그인은 미검증)
- [x] Preview 자동 배포 중지, 운영 DB 변수는 Production에만 적용
- [x] 실제 운영 브라우저에서 회원·게시글 CRUD·세션 유지·타인 변경 차단 확인
- [x] 운영 관리자 로그인·검색/페이징·숨김/복구 확인
- [x] URL·배포 커밋·확인 결과 기록

운영 URL: https://side-board.vercel.app · 현재 배포 커밋 `c16ab96d` · 배포 ID `dpl_HeVCqh1vNggv4rpvfMD2XHX5wnyG` (`READY`). 일반 HTTP 요청으로 홈 200, 게시글 API 200(18개), 비로그인 관리자 API 401을 확인했습니다. 확인 직후 해당 배포의 error/fatal 로그는 조회되지 않았습니다. 이후 운영 Playwright로 관리자 로그인·검색·페이지 보정·숨김/복구·로그아웃과 회원/게시글 전체 흐름까지 확인하고 임시 데이터를 정리했습니다.

### v10.4 · 운영

[운영·복구 안내](operations-guide.md). `feature/side-release-v10`의 인증 제한·health·만료 정리를 운영에 배포했습니다. [CI](https://github.com/shoon0615/test_project/actions/runs/47079813239)에서 테스트 105개와 격리 복원이 통과했고 운영 health/429도 확인했습니다. 정기 백업 예약·외부 감시는 실제 활성화와 구분해 절차만 제공합니다.

- [x] 반복 로그인 요청 제한과 429 응답 검증
- [x] 비밀을 제외한 오류 로그·상태 확인과 운영 확인 절차
- [x] DB 정기 백업·격리 복원 확인·만료 세션 정리 절차
- [x] 앱 롤백과 DB 복원의 차이·순서·주의점 기록

### v10.5 · Release

- [x] 실행·테스트·배포·운영 문서 링크 점검
- [x] 실제 배포 결과·알려진 제한·후속 계획 정리
      태그와 최종 출시 상태는 [board-v10.0.0 Release](https://github.com/shoon0615/test_project/releases/tag/board-v10.0.0)와 [Issue #8](https://github.com/shoon0615/test_project/issues/8)에서 확인합니다. 이 저장소 문서에는 출시 전 검증 결과와 절차를 기록하고, 최종 운영 커밋은 Release가 가리키는 main 커밋으로 식별합니다.

## 문서는 어디에 두나요?

- [README](../../README.md): 프로젝트 소개와 실행 진입점
- [샘플](../temp/sample-guide.md): 화면 → 요청 → 테스트 읽기
- [구조 검토](../03-review/architecture-review.md): 폴더 역할과 의존 방향
- [테스트 설명](../temp/testing-guide.md): 도구 역할과 예시
- [notes](../notes.md): 버전별 변경과 검증 기록
- Wiki: 위 원본 문서를 찾는 안내. 다른 예제의 기존 Wiki 문서는 보존합니다.

## Git 작업 흐름

Issue → `feature/side-release-v10` 하나에서 세부 버전별 구현·검증·커밋·push → v10 전체 완료 후 기존 `feature/side-fo-ui`에 한 번만 no-ff 병합 → dev에 merge commit → main에 squash merge → main을 dev로 동기화 순서입니다. 이후 작업 브랜치는 dev에서 파생합니다. 기존 v10.1~v10.3 병합 이력은 유지합니다. PR을 사용할 때는 저장소의 `board.md` 템플릿을 선택합니다. GitHub의 Issue 자동 종료는 기본 브랜치 병합 조건에 영향을 받으므로 현재 통합 브랜치의 완료 상태를 직접 확인합니다.

Spring Boot + PostgreSQL, 이어서 Docker PostgreSQL + NestJS는 첫 배포 이후의 후속 학습으로 유지합니다. 이번 Docker DB 테스트가 이 후속 단계를 완료한 뜻은 아닙니다.

## 출시 범위와 제한

기본 게시판의 자체 인증·작성자 권한·관리자 운영, Prisma/Supabase 저장, CI와 운영 health/인증 제한을 포함합니다. 검증된 CI는 테스트 105개와 격리 DB 백업/복원이며 실제 운영 브라우저의 회원·게시글·관리자 흐름도 통과했습니다.

운영 백업 예약/PITR, 외부 오류 알림, 별도 Preview DB는 활성화하지 않았습니다. 운영 검증 명령은 관리자 미설정 시 PENDING을 출력하므로 종료 코드만으로 완료를 판단하지 않습니다. 이는 초기 학습 게시판의 현재 운영 한계이며, 큰 트래픽을 전제로 한 운영 완료를 뜻하지 않습니다.

후속 개발은 dev에서 새 버전 브랜치를 만들며 Java/Spring Boot/PostgreSQL, 그다음 Docker PostgreSQL/NestJS 연결 계획을 유지합니다.
