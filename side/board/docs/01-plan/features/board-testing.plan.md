# board-testing · v9.7 테스트 계층 보완 계획

2026-12-03. 사용자 승인: Jest 없이 Vitest·RTL·MSW를 도입하고 기존 Playwright·실제 DB 검사를 유지한다. Spring Boot/NestJS 연결과 기존 배포 로드맵은 후속 요구로 보존한다.

1. 호환 정식 버전을 고정하고 Vitest 설정·DOM 환경·MSW 생명주기·별도 실행 명령 구성.
2. 기존 검색 parser의 순수 테스트, 검색 실패 후 조건 유지 재시도·401/403·응답 계약의 회귀 테스트 작성. 이미 동작하는 부분은 TDD 신규 구현으로 부르지 않음.
3. 재시도 요청 중에도 진행 문구·비활성 버튼을 제공하는 동작을 Red로 재현한 뒤 최소 구현.
4. runner 수집 범위를 분리하고 테스트 전용 TypeScript 검사. unhandled HTTP는 오류, 요청 조건·DOM 결과를 검증. 실제 DB/서버 호출 없음.
5. Vitest·빌드/HTTP·기존 Playwright·DB 회귀·lint/형식, 독립 리뷰 후 README/notes/학습 문서 갱신.

기존 feature 브랜치에서 진행한다. 사용자 db.json·비밀·인증 파일·외부 bkit 사본은 변경하지 않는다. commit/push는 이번 요청에 포함하지 않는다.
