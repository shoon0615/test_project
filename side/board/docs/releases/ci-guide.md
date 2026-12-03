# v10.2 · 자동 검사(CI)

CI는 새 컴퓨터에서도 같은 코드가 실행되는지 확인하는 자동 검사입니다. 설정은 [board-ci.yml](../../../../.github/workflows/board-ci.yml)에 있습니다.

## 언제 실행되나요?

- `main`, `dev`, `feature/side-*` 브랜치에서 게시판 또는 CI 설정을 변경해 push할 때
- `main` 또는 `dev`를 대상으로 하는 모든 PR에서

PR 조건의 브랜치는 병합할 대상 브랜치입니다.

## 무엇을 검사하나요?

`npm ci` → 타입·lint → Vitest → 운영 빌드 → HTTP·Playwright → Docker PostgreSQL 순서입니다. 마지막 단계는 임시 DB에 migration과 권한 설정을 적용해 검사하고 컨테이너를 삭제합니다.

Ubuntu 24.04와 Node 22를 사용하며 Actions 버전은 커밋으로 고정합니다. 운영 DB 비밀번호나 로컬 `.env` 없이 실행합니다. JSON 테스트와 DB 테스트는 각각 임시 데이터를 사용합니다.

## 결과는 어디에서 보나요?

GitHub의 Actions → Board CI에서 브랜치와 커밋을 확인합니다. Playwright 실패 자료는 7일 보존하며, Node로 실행하는 DB 테스트는 실행 로그에서 확인합니다.

로컬에서는 `npm run test:fast`로 빠르게 확인할 수 있습니다. 현재 작업 환경은 서버 포트 생성이 제한되어 전체 빌드·브라우저 검사는 원격 CI 결과로 판단합니다. CI 성공과 운영 배포 완료는 별개입니다.

## main과 dev의 역할

- `main`: 운영 브랜치. Vercel Production은 이 브랜치의 `side/board`를 배포합니다. 배포 단위 변경을 **Squash and merge**하여 한 커밋으로 남깁니다.
- `dev`: 개발 통합 브랜치. 작업 브랜치를 **Create a merge commit**으로 병합해 상세 커밋과 분기 이력을 보존합니다. Preview는 별도 DB 준비 전까지 비활성화합니다.
- 작업 브랜치: `dev`에서 파생하며 버전 하나를 브랜치 하나에서 완료합니다. 중간 커밋은 push할 수 있습니다.

이번 전환은 기존 이력을 보존해 v10 → `feature/side-fo-ui` → dev(merge commit) → main(squash) 순서입니다. dev에 있던 다른 학습 예제도 함께 승격하지만 배포 root는 `side/board`만 사용합니다.

main에 squash한 뒤에는 **main → dev를 merge commit으로 동기화**합니다. 다음 배포의 기준점에 운영 커밋을 포함해 이전 변경이 반복해서 비교되는 것을 방지합니다. main 자체에는 이 동기화 merge commit을 만들지 않습니다. 강제 push나 과거 이력 재작성은 사용하지 않습니다.

PR은 경로 필터 없이 CI를 실행합니다. 필수 검사로 지정했을 때 경로 때문에 검사가 영원히 대기하는 상황을 피하기 위함입니다. push 검사는 게시판/CI 경로 변경에 한정합니다.
