# v9.6 · Prisma 연결과 학습 예제 비교 검토

2026-12-02. 사용자가 HEROPY 예제와 전체 연결 흐름을 비교하고 유익한 부분을 직접 반영하도록 위임했다. 기존 기능·인증·실제 DB 데이터는 유지하며, 새 API나 구조 전환을 만들지 않는다.

## 접근 비교와 판단

- 예제처럼 import 시 단일 prisma 생성: 짧지만 JSON 모드/격리 테스트/이관에 필요 없는 Client도 구성한다.
- 기존 지연 factory + 전역 공유 유지: JSON 모드와 분리된 도구용 연결을 지원한다. 이 방식을 유지한다.
- 연결별 Map: 여러 DB가 동시에 필요한 요구가 없고 풀 수가 늘어날 수 있어 도입하지 않는다.

개발에만 global, 운영에 module singleton을 두는 관례 자체는 유효하다. 현재 모든 모드의 프로세스 내 전역 재사용도 잘못이 아니며 운영 성능 개선 근거가 없어 그대로 둔다. 전역은 서버 인스턴스 사이에 공유되지 않는다.

## 수정과 검증 계획

1. `tests/database-client.integration.ts`: 같은 URL 재사용, 다른 URL 거부·비밀 비노출, 응답 없는 로컬 TCP DB의 유한 대기 실패를 먼저 확인한다.
2. `src/common/server/database.ts`: max3 유지, pg 연결/풀 대기 10초 설정. 공유 URL fingerprint를 저장하고 불일치 시 서버 재시작을 요구한다. 자동 연결 교체·기존 풀 종료는 하지 않는다.
3. `tests/database.integration.ts`: 실제 SQL 이벤트로 세션 조회에 hash/salt/알고리즘 필드가 포함되는 Red를 확인한다. `postgres-auth.ts`에서 회원 세션은 expiresAt와 회원 id/displayName만 select한다. 기존 만료·폐기·인가는 유지한다.
4. 최신 빌드 후 격리 PostgreSQL 전체 흐름, 기존 관리자/게시판 회귀, lint·형식 검사. 실제 Supabase는 읽기 전용 최종 확인만 한다.
5. temp 비교 문서와 README/notes에 v9.6 판단·증거·유지 이유를 기록한다. 별도 최종 리뷰를 받는다.

10초는 연결 수립/풀 획득 제한이며 SQL 실행 전체 timeout이 아니다. 속도가 몇 배 빨라졌다는 주장은 하지 않는다. max3 최적값·인덱스 추가는 부하 실측 없이 변경하지 않는다. DB URL이나 hash를 로그에 출력하지 않는다. 환경/생성 Client 변경 후 개발 서버 재시작 원칙을 유지한다.

## 실행 원장

- Red: 기존 공유 Client는 다른 DB URL에도 동일 연결을 반환했다. 무응답 TCP 검사는13초 후 테스트 마감에 도달했다. 세션 실제 SQL에서 passwordHash를 확인했다. 테스트용 로컬 컨테이너는 종료했다.

- Green: 동일 URL 재사용/다른 URL 비밀 없는 거부, 무응답 TCP 약10초 종료, 실제 SQL에서 비밀번호 열 미조회 포함 격리 PostgreSQL12/12 통과. 최신 Turbopack build(TypeScript 포함)와 lint 통과.
- 실제 Supabase는 읽기 전용 db:check로 연결 성공·게시글20/회원2 확인. 사용자 활동으로 데이터가 늘어날 수 있어 이관 당시15글을 고정 기대값으로 삼지 않는다.
- 독립 리뷰: config/schema/권한·factory·게시글·세션·이관·호출 경계에서 추가 수정이 필요한 구체적 결함 없음.

- 최종 기존 브라우저/조회 회귀12/12 통과. lint·코드/문서 형식·공백·문서 로컬 링크 검사 통과. bkit pre/post-write는 minor_change로 분류했다. 사용자 DB/schema·배포·commit/push 변경 없음.
