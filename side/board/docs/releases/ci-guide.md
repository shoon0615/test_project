# v10.2 · 자동 검사(CI)

CI는 새 컴퓨터에서도 같은 코드가 실행되는지 확인하는 자동 검사입니다. 설정은 [board-ci.yml](../../../../.github/workflows/board-ci.yml)에 있습니다.

## 언제 실행되나요?

- `feature/side-*` 브랜치에서 게시판 또는 CI 설정을 변경해 push할 때
- `feature/side-fo-ui`를 대상으로 하는 PR에서 해당 파일을 변경할 때

PR 조건의 브랜치는 병합할 대상 브랜치입니다.

## 무엇을 검사하나요?

`npm ci` → 타입·lint → Vitest → 운영 빌드 → HTTP·Playwright → Docker PostgreSQL 순서입니다. 마지막 단계는 임시 DB에 migration과 권한 설정을 적용해 검사하고 컨테이너를 삭제합니다.

Ubuntu 24.04와 Node 22를 사용하며 Actions 버전은 커밋으로 고정합니다. 운영 DB 비밀번호나 로컬 `.env` 없이 실행합니다. JSON 테스트와 DB 테스트는 각각 임시 데이터를 사용합니다.

## 결과는 어디에서 보나요?

GitHub의 Actions → Board CI에서 브랜치와 커밋을 확인합니다. Playwright 실패 자료는 7일 보존하며, Node로 실행하는 DB 테스트는 실행 로그에서 확인합니다.

로컬에서는 `npm run test:fast`로 빠르게 확인할 수 있습니다. 현재 작업 환경은 서버 포트 생성이 제한되어 전체 빌드·브라우저 검사는 원격 CI 결과로 판단합니다. CI 성공과 운영 배포 완료는 별개입니다.
