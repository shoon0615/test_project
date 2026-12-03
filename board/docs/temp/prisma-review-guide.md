# Prisma 연결 코드가 예제마다 다른 이유

2026-12-02 · v9.6. [HEROPY 글](https://www.heropy.dev/p/bCffI2), 사용자가 제시한 코드, 현재 게시판 구현을 비교했습니다. 코드를 짧게 만드는 것과 앱의 요구에 맞게 만드는 것은 구분해서 판단합니다.

## 1. 두 코드의 목적은 같습니다

Prisma Client를 요청마다 새로 만들면 각각의 연결 풀이 생길 수 있습니다. 두 구현 모두 **하나의 서버 실행 환경에서 Client를 재사용**하려는 목적입니다. 개발 중 파일 수정으로 모듈이 다시 실행되는 상황에서도 재사용하도록 `globalThis`를 활용합니다. [Prisma 공식 Next.js 예제](https://www.prisma.io/docs/guides/v7/frameworks/nextjs)도 개발 환경의 전역 재사용을 설명합니다.

다만 globalThis는 모든 서버가 공유하는 저장소가 아닙니다. 서버가 두 개면 각 서버의 Client와 풀이 따로 있습니다. 회원 세션을 두 서버가 함께 사용하는 것은 globalThis 때문이 아니라 **같은 DB에 세션을 저장했기 때문**입니다.

## 2. 블로그와 현재 프로젝트의 차이

아래 블로그 열은 [HEROPY 원문](https://www.heropy.dev/p/bCffI2)의 학습 흐름을 간략히 요약한 것입니다. 현재 프로젝트 열과 유지 판단은 이번 코드 검토 결과입니다.

| 비교        | 블로그 예제            | 현재 프로젝트와 판단                                       |
| ----------- | ---------------------- | ---------------------------------------------------------- |
| Client 생성 | 모듈에서 즉시 생성     | DB 모드로 필요할 때 생성. JSON 모드 지원 때문에 유지       |
| 생성 경로   | app/generated          | src/generated. schema의 output과 일치하므로 유지           |
| 환경 변수   | DATABASE_URL 직접 참조 | 서버에서 검증한 값을 전달. 누락·TLS 오류를 먼저 확인       |
| 재사용      | 개발에서 global 저장   | 모든 모드에서 프로세스 내 global 재사용. 변경 필요 없음    |
| 테이블 준비 | Table Editor와 db pull | 전용 board 스키마와 migration으로 변경 이력 유지           |
| 구조 반영   | db push 학습           | 기존 migration을 deploy. 실제 데이터가 있는 DB의 이력 보존 |
| DB 역할     | postgres 연결          | 앱 DML 역할과 migration 역할 분리                          |
| 쓰기 예제   | GET에서 생성·수정 실습 | 실제 API는 POST/PUT/DELETE와 인증·인가 유지                |

블로그는 작은 예제로 동작을 확인하는 목적입니다. 현재 게시판에는 파일/DB 선택·기존 인증·데이터 이관·운영 이력이 있어 연결 코드에 필요한 책임이 더 많습니다. 예제의 GET 쓰기를 실제 API로 복사하거나, 변경 이력을 없애기 위해 db push로 바꾸지는 않습니다.

## 3. database.ts는 이렇게 읽으면 됩니다

[실제 파일](../../ui/src/common/server/database.ts)은 다음 두 함수를 제공합니다.

```text
createDatabase(주소)
  → 독립 Client 생성
  → 테스트·이관 CLI가 사용
  → 작업이 끝나면 해당 소유자가 disconnect

sharedDatabase(주소)
  → 최초 호출이면 Client 생성 후 보관
  → 같은 주소로 다시 호출하면 기존 Client 반환
  → 주소가 다르면 재시작 안내와 함께 거부
  → 앱의 일반 요청마다 disconnect하지 않음
```

앱에서는 [domain/database.ts](../../ui/src/domain/database.ts)가 검증된 주소를 가져와 sharedDatabase를 호출합니다. common의 연결 도구는 회원·게시글 업무 규칙이나 환경변수 파일을 직접 알 필요가 없습니다.

### 왜 prisma 상수를 바로 export하지 않았나요?

`export const prisma = ...`도 일반적인 방식입니다. 현재는 다음 요구를 위해 함수 방식을 유지했습니다.

- JSON 모드에서도 DB 환경 없이 앱을 사용할 수 있어야 합니다.
- 임시 테스트 DB와 이관 도구에는 서로 독립된 Client가 필요합니다.
- 환경 검증과 연결 생성의 책임을 분리합니다.

호출될 때까지 Client 구성을 미루는 것을 **지연 초기화**라고 합니다. 또한 PrismaPg 안의 풀도 필요한 시점에 실제 연결을 만듭니다. 모듈을 불러오는 즉시 어댑터를 만든다고 즉시 TCP 연결까지 생긴다고 단정하지 않습니다. [pg Pool 설명](https://node-postgres.com/apis/pool)을 참고합니다.

### NODE_ENV 조건이 없으면 잘못인가요?

아닙니다. 블로그처럼 운영에서는 모듈의 singleton을 사용하고 개발에서만 global에 보관할 수 있습니다. 현재처럼 운영에서도 해당 실행 환경의 global에 보관하는 방식도 재사용 목적에 맞습니다. 이 조건을 추가하면 요청이 더 빨라진다는 측정 근거는 없어 바꾸지 않았습니다.

`as unknown as ...`와 현재의 `as typeof globalThis & { ... }`도 TypeScript에 전역 속성의 타입을 알려주는 표현 차이입니다. 그 표현이 실제 연결을 만들거나 런타임 검증을 해 주지는 않습니다.

### DATABASE_URL 뒤의 !는 무엇인가요?

TypeScript에게 값이 없지 않다고 개발자가 보장하는 표현입니다. 실제 환경변수를 검사하거나 값을 채워 주지는 않습니다. 현재 프로젝트는 [환경 스키마](../../ui/src/config/env-schema.ts)와 getDatabase로 설정을 확인한 뒤 주소를 전달합니다.

## 4. 실제로 개선한 부분

### 4-1. DB 연결과 풀 대기에 10초 제한

기존에는 max:3만 지정했습니다. 설치된 pg-pool 코드와 [공식 문서](https://node-postgres.com/apis/pool)에서 connectionTimeoutMillis 기본값이 제한 없음인 것을 확인했습니다. [Prisma 7 전환 안내](https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7)도 드라이버 기본값 차이를 설명합니다.

```ts
new PrismaPg({
  connectionString,
  max: 3,
  connectionTimeoutMillis: 10_000
})
```

응답하지 않는 로컬 TCP 서버로 재현했을 때 기존 코드는 테스트 마감13초까지 연결을 기다렸고, 수정 후 약10초에 실패를 반환했습니다. 이것은 장애를 유한 시간 안에 인식하도록 하는 변경입니다. **SQL 실행 전체를10초로 제한하는 설정은 아닙니다.** 실제 응답 속도가 빨라졌다는 성능 측정도 아닙니다.

max:3은 각 풀의 최대 연결 수입니다. 서버 인스턴스가 늘어나면 총 연결 수도 늘어날 수 있습니다. 현재 데이터와 테스트만으로 최적 연결 수를 단정할 수 없어3을 유지했습니다.

### 4-2. 공유 Client에 다른 주소가 들어오면 거부

기존 sharedDatabase는 첫 주소로 만든 Client가 있으면 다른 주소를 받아도 그대로 돌려줬습니다. 현재 정상 경로는 하나의 고정된 주소지만, 함수 자체가 잘못된 DB를 조용히 재사용할 여지가 있었습니다.

수정 후에는 주소의 SHA-256 fingerprint를 보관하고 같은 설정인지 확인합니다. 다르면 비밀번호·주소를 출력하지 않고 **서버 재시작**을 요구합니다. 진행 중인 요청이 사용할 수 있는 풀을 자동 종료하거나, 주소별 풀을 계속 추가하지 않습니다.

환경변수와 생성 Client를 바꿨을 때는 원래도 서버 재시작이 필요합니다. 새 fingerprint 정보가 없는 이전 개발 인스턴스가 남아 있어도 재시작 안내가 나올 수 있습니다. 이 검사는 생성된 Client 버전이나 DB schema 자체의 일치를 검사하는 기능은 아닙니다.

### 4-3. 회원 세션에서는 필요한 회원 정보만 조회

기존 [postgres-auth.ts](../../ui/src/domain/auth/server/postgres-auth.ts)는 세션의 회원 관계를 통째로 가져왔습니다. 로그인 상태 확인에는 비밀번호 해시·salt가 필요하지 않습니다.

```ts
select: {
  expiresAt: true,
  member: { select: { id: true, displayName: true } }
}
```

이제 세션 만료 시각과 회원 ID·표시 이름만 가져옵니다. 실제 SQL 로그를 테스트 메모리에서 검사해 비밀번호 관련 열이 조회되지 않는 것을 확인합니다. 기존 코드도 공개 응답에는 해시를 반환하지 않았으며, 이번 변경은 **DB에서 읽는 데이터 자체를 줄이는 개선**입니다. 비밀번호를 검사하는 로그인 조회는 필요한 해시를 계속 사용합니다.

## 5. 다른 파일은 왜 유지했나요?

| 검토 범위               | 확인·판단                                                                                                                              |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| prisma.config.ts        | CLI 주소와 앱 주소 분리, .env.local 로딩, board 이력 저장 유지. 설치된 CLI에서 인식하는 현재 파일명을 단순히 예제 이름으로 바꾸지 않음 |
| schema와 migration      | 기존 문자열 ID·제약·인덱스·board 스키마 유지. BigInt로 바꾸면 기존 데이터/API 계약이 달라짐                                            |
| runtime-permissions.sql | 서버용 DML 정책과 별도 역할 유지. Prisma가 자동으로 RLS를 우회하는 것은 아님                                                           |
| posts 저장소            | 파라미터 SQL·검색 계약·한국어 정렬·count/목록 snapshot·수정 조건·운영 트랜잭션 유지                                                    |
| 회원·관리자 인증        | 기존 쿠키·scrypt·만료·폐기 유지. Supabase Auth로 교체하지 않음                                                                         |
| Route Handler           | 조회와 쓰기 HTTP 메서드 구분, 입력 검증·작성자/관리자 권한 검사 유지                                                                   |
| import와 CLI            | 원본 fingerprint·백업·충돌 거부·원자적 이관 유지. DB 실패 시 JSON 자동 우회 없음                                                       |
| 관리자 Query            | v9.5의 명시적 검색·페이지 최신 재조회 유지. DB 연결 singleton과 브라우저 캐시는 다른 문제                                              |

현재 raw SQL은 검색 문자·정렬 계약을 보존하는 특정 조회에 사용합니다. Prisma.sql 파라미터 바인딩을 유지하며, 코드를 짧게 만들려고 임의 문자열 SQL로 바꾸지 않습니다. 반대로 성능 측정 없이 모든 조회를 raw SQL로 바꾸지도 않습니다.

이 검토로 애플리케이션 전체의 모든 결함이 없다고 보장하는 것은 아닙니다. 이번 범위는 Prisma 연결 전환과 그 호출 경로이며, 배포 부하·네트워크 장애 복구·운영 정책은 별도 검증이 필요합니다.

## 6. 확인 기록

세 개선의 실패를 먼저 재현한 뒤 수정했습니다. 테스트는 사용자 DB를 수정하지 않는 로컬 TCP 서버와 임시 PostgreSQL을 사용합니다. 최종 빌드(TypeScript 포함)·lint·형식/공백 검사와 격리 DB12개·기존 브라우저/조회12개가 모두 통과했습니다. 실제 Supabase는 읽기 전용 연결 확인만 했습니다. 상세 결과는 [작업 노트](../notes.md)와 [설계·실행 기록](../02-design/features/board-database-review.design.md)에 기록했습니다. 이전 전역 Client가 남은 개발 서버는 한 번 재시작합니다.

[초기 설치·명령 가이드](prisma-connection-guide.md) · [Framework/Server/ORM/MCP와 인증](supabase-auth-guide.md)
