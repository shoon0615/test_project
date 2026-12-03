# v9.9.1 · 샘플 검증 기록

## 설계와 구현 대조

- API·목록 파일 2개가 기존 공개 계약·HTTP·조회 경계를 재사용합니다. 별도 제품 URL이나 메뉴는 추가하지 않았습니다.
- 단위 예시 2개와 화면 예시 3개를 제공하며 기존 Vitest 프로젝트·support에서 실행합니다.
- `test:sample`, 읽는 순서와 짧은 실습, README 진입점·notes의 버전 기록을 추가했습니다.
- 새 화면의 세 요구가 빈 구현에서 실제 assertion 실패하는 것을 확인한 뒤 구현했습니다. 입력 schema 예시는 기존 동작의 설명이며 신규 TDD 구현이 아닙니다.

bkit의 로컬 plan/design/pre-write/post-write/analyze handler와 문서를 사용하고 위 항목을 직접 대조했습니다. 자동 커버리지나 자동 설계 일치율을 측정한 결과는 아닙니다. React 검토에서는 Hook 위치·공급자/경계 위치·목록 key·불필요한 상태·서버 모듈 의존을 확인했습니다.

## 실행 결과

애플리케이션의 `tsc --noEmit`, 변경 파일의 Prettier 검사와 `git diff --check`도 통과했습니다.

| 검사                         | 결과                                                           |
| ---------------------------- | -------------------------------------------------------------- |
| `npm run test:sample`        | 5개 통과                                                       |
| `npm run typecheck:test`     | 통과                                                           |
| `npm run lint`               | 통과                                                           |
| `npm test`의 Vitest 단계     | 9개 파일, 50개 통과(단위26/화면24)                             |
| Turbopack 빌드               | CSS 처리용 자식 프로세스의 포트 생성 EPERM. 권한 재시도도 동일 |
| `npm run build -- --webpack` | TypeScript `--showConfig` 출력 해석 오류로 실패                |
| HTTP 통합 검사               | 빌드 실패로 미실행. 별도 로컬 임시 포트 확인도 EPERM           |

기본 빌드의 첫 실패와 대체 빌드 실패를 구분해 기록합니다. TypeScript CLI의 `--showConfig` 단독 실행은 JSON을 출력하지만 Next.js 빌드는 해석 오류로 중단됐습니다. 이 작업에서 빌드 설정이나 설치 패키지를 수정하지 않았습니다. 포트 사용이 가능한 환경에서 빌드·HTTP 검사를 다시 실행해야 합니다.

사용자의 `db.json`·외부 bkit 사본·로컬 환경 설정은 변경하지 않았습니다. 서버 API·DB·권한 동작을 바꾸지 않았으며 Playwright·DB 통합 검사는 이번 작업에서 다시 실행하지 않았습니다.
