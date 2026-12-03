# json-server에서 Prisma로 연결하기

이 문서는 v9에서 진행한 연결 작업과 이후 나눈 설명을 정리한 학습용 문서입니다. **현재 프로젝트는 초기 구성이 끝났으므로 `prisma init`을 다시 실행할 필요가 없습니다.** 새 프로젝트를 처음 만드는 과정과 기존 프로젝트를 실행하는 과정을 구분해서 읽어 주세요.

## 1. 무엇이 바뀌었나요?

```text
이전: 브라우저 → Next.js API → json-server → db.json
현재: 브라우저 → Next.js API → Prisma → Supabase PostgreSQL
```

화면에서 호출하는 `/api/posts`는 유지하고, Next.js 서버 내부의 저장 방식을 바꿨습니다.

| 이름        | 쉽게 이해하기                              | 이번 역할                     |
| ----------- | ------------------------------------------ | ----------------------------- |
| json-server | JSON 파일을 API로 읽고 쓰게 하는 개발 서버 | 이전 게시글 저장 경로         |
| PostgreSQL  | 데이터를 표와 관계로 저장하는 DB           | 실제 데이터 저장              |
| Supabase    | PostgreSQL 등을 제공하는 서비스            | 기존 프로젝트의 DB 제공       |
| Prisma      | 서버 코드에서 DB를 다루는 도구             | 모델·조회·저장·구조 변경 관리 |

**Prisma는 별도 HTTP API 서버가 아닙니다.** Next.js 서버 코드 안에서 PostgreSQL에 연결합니다. 기존 회원 로그인·권한 검사도 Next.js에서 유지했습니다.

## 2. API 주소와 DB 주소는 다릅니다

| 주소 종류       | 예시                                            | 사용하는 곳                   |
| --------------- | ----------------------------------------------- | ----------------------------- |
| 게시판 API      | `/api/posts`                                    | 브라우저 → Next.js            |
| json-server API | `http://127.0.0.1:3001/posts`                   | Next.js → json-server         |
| DB 접속 주소    | `postgresql://사용자:비밀번호@호스트:포트/DB명` | 서버의 Prisma/pg → PostgreSQL |

DB 접속 주소에는 비밀번호가 있으므로 브라우저나 `NEXT_PUBLIC_` 변수에 넣지 않습니다. Supabase Publishable Key도 DB 비밀번호를 대신하지 않습니다.

추후 Spring Boot와 NestJS API가 생겨도 모든 서버에 같은 요청을 보내는 것은 아닙니다. 이번 학습처럼 같은 게시판을 여러 백엔드로 구현한다면 사용할 백엔드를 하나 선택할 수 있습니다. 회원·결제처럼 역할이 다른 API라면 여러 서버를 함께 사용할 수도 있습니다.

**현재 구현된 선택은 `BOARD_STORAGE`뿐입니다.** 대화에서 예시로 든 `BOARD_API_PROVIDER`, `SPRING_API_URL`, `NEST_API_URL`은 아직 구현된 설정이 아닙니다.

## 3. 현재 저장 방식을 선택하는 설정

로컬 `.env.local` 또는 `.env`에 설정합니다. 현재 작업 환경은 `postgres`, 공유하는 `.env.example`의 기본 예시는 `json`입니다.

```env
BOARD_STORAGE=postgres
```

| 설정                     | 게시글·운영 이력        | 회원·세션                |
| ------------------------ | ----------------------- | ------------------------ |
| `BOARD_STORAGE=json`     | json-server의 `db.json` | 로컬 `.board-auth/` 파일 |
| `BOARD_STORAGE=postgres` | PostgreSQL              | PostgreSQL               |

JSON 모드에서 json-server 주소를 바꾸려면 다음 값을 사용합니다. 생략하면 `http://127.0.0.1:3001`입니다.

```env
BOARD_STORAGE=json
JSON_SERVER_URL=http://127.0.0.1:3001
```

현재 `npm run dev`는 **저장 모드와 관계없이 json-server와 Next.js를 함께 실행**합니다. `dev:db` 명령은 포트 3001로 고정되어 있습니다. `JSON_SERVER_URL`을 다른 주소로 바꾼다고 이 서버의 실행 포트까지 바뀌지는 않습니다.

따라서 PostgreSQL 모드에서도 json-server가 켜져 있을 수 있지만 게시판 저장소로는 사용하지 않습니다. 서버 실행과 앱의 연결 선택은 별개입니다. 환경 변수를 바꾸면 개발 서버를 재시작합니다.

## 4. 새 프로젝트에서 Prisma를 처음 준비한다면

아래는 **초기 구성 과정을 이해하기 위한 예시**입니다. 이미 구성된 이 저장소에서는 다음 절의 `npm ci` 절차를 사용합니다. 버전은 현재 프로젝트에 고정된 값을 기준으로 합니다.

### 4-1. 필요한 패키지 설치

```bash
npm install --save-dev prisma@7.10.1 @types/pg@8.23.1
npm install @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1 pg@8.23.1 dotenv@18.0.10
```

| 패키지               | 역할                                               |
| -------------------- | -------------------------------------------------- |
| `prisma`             | init·generate·validate·migrate 명령을 실행하는 CLI |
| `@prisma/client`     | 생성된 Prisma Client가 사용하는 런타임             |
| `@prisma/adapter-pg` | Prisma와 PostgreSQL 드라이버를 연결하는 어댑터     |
| `pg`                 | 실제 PostgreSQL 연결·쿼리를 담당하는 드라이버      |
| `dotenv`             | CLI에서도 환경변수 파일을 읽도록 지원              |
| `@types/pg`          | TypeScript에서 pg의 타입 확인 지원                 |

Prisma만 설치한다고 DB 접속이나 게시글 저장 코드까지 자동 완성되는 것은 아닙니다. 이 프로젝트의 스크립트 실행에는 별도로 `tsx`도 사용하며 이미 의존성에 등록되어 있습니다.

### 4-2. 초기 파일 만들기: prisma init

```bash
npx prisma init --datasource-provider postgresql --output ../src/generated/prisma
```

`npx`는 프로젝트에 설치한 Prisma CLI를 실행합니다. `init`은 설정 파일과 schema 등의 **시작 파일을 준비하는 명령**입니다. PostgreSQL을 사용한다고 명시하고 Client 생성 위치를 지정한 예시입니다.

이 명령만으로 Supabase 프로젝트를 만들거나, 게시글 테이블을 적용하거나, JSON 데이터를 옮기지는 않습니다. 현재 저장소에는 해당 파일들이 이미 있으므로 다시 실행하지 않습니다. 이번 문서 작성에서는 `npx prisma init --help`로 설치된 CLI 옵션만 확인했습니다.

### 4-3. 모델과 연결 설정 작성

현재 프로젝트의 schema 핵심은 다음과 같습니다.

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
  schemas  = ["board"]
}
```

- `schema.prisma`: 회원·게시글 같은 표의 설계도입니다. 실제 모델도 여기에 정의합니다.
- `prisma.config.ts`: schema·migration 경로와 CLI의 DB 연결 주소를 정합니다.
- `src/common/server/database.ts`: 앱 실행 중 Prisma Client와 pg 어댑터를 연결합니다.

**현재 Prisma 7 구성에서는 연결 URL을 `prisma.config.ts`에서 설정합니다.** 예전 예제의 `schema.prisma`에 `url`·`directUrl`을 넣는 형태를 그대로 복사하지 않습니다. 최신 문서와 명령은 버전에 따라 달라지므로 이 저장소의 고정 버전·설정 파일을 기준으로 확인합니다.

### 4-4. DB 주소와 인증서 설정

실제 값은 로컬 비밀 파일에만 둡니다. 아래는 복사해서 바로 연결할 수 없는 설명용 예시입니다.

```env
BOARD_STORAGE=postgres
DATABASE_URL="postgresql://APP_USER:ENCODED_PASSWORD@POOL_HOST:6543/postgres?schema=board&sslmode=verify-full"
DIRECT_URL="postgresql://MIGRATION_USER:ENCODED_PASSWORD@SESSION_HOST:5432/postgres?schema=board&sslmode=verify-full"
```

| 변수           | 현재 프로젝트의 용도                                   |
| -------------- | ------------------------------------------------------ |
| `DATABASE_URL` | 앱 실행용 최소 권한 계정, transaction pooler 연결      |
| `DIRECT_URL`   | migration 관리자 연결, 현재는 IPv4 session pooler 사용 |

`DIRECT_URL`이라는 변수 이름이 물리적인 직접 연결을 보장하지는 않습니다. 실제 호스트와 포트가 연결 방식을 결정합니다. 현재 CLI는 DIRECT_URL을 우선하고, 없을 때 DATABASE_URL을 사용합니다. 앱 계정은 DDL 권한이 없으므로 migration에는 관리자 주소를 따로 설정합니다.

비밀번호 특수문자는 URL 인코딩합니다. 이번에는 인증서 체인 오류도 발생해 Supabase에서 받은 CA 인증서를 `.certs/prod-ca-2021.crt`에 두고 **두 URL에** 다음 항목을 추가했습니다.

```text
&sslrootcert=/절대경로/board/ui/.certs/prod-ca-2021.crt
```

`verify-full`로 서버 인증을 유지했습니다. 환경변수·인증서·백업은 Git에서 제외합니다. 현재 Prisma CLI와 이관 CLI의 값 선택 순서는 **이미 설정된 프로세스 환경 변수 → `.env.local` → `.env`**입니다.

### 4-5. 생성·검사·DB 적용은 서로 다릅니다

| 명령                                     | 의미                                     | DB 표 변경 |
| ---------------------------------------- | ---------------------------------------- | ---------- |
| `npx prisma init`                        | 시작 파일 준비                           | 안 함      |
| `npx prisma validate`                    | schema 형식 검사                         | 안 함      |
| `npx prisma generate`                    | 모델을 사용할 TypeScript Client 생성     | 안 함      |
| `npx prisma migrate dev --name 변경이름` | 개발용 DB에서 migration 생성·적용        | 함         |
| `npx prisma migrate deploy`              | 저장소에 있는 migration을 대상 DB에 적용 | 함         |

`migrate dev`는 별도 개발 DB에서 모델 변경을 만들 때 사용하는 명령입니다. 초기화를 요구할 수도 있으므로 실제 사용자 데이터가 있는 Supabase에서 무작정 실행하지 않습니다. 이 프로젝트의 실제 Supabase 적용은 **준비된 migration을 `migrate deploy`로 적용**했습니다. `migrate reset`은 사용하지 않았습니다.

또한 **표를 만드는 migration과 기존 데이터를 옮기는 import는 다른 작업**입니다.

## 5. 이미 구성된 이 프로젝트를 받아 실행한다면

```bash
cd board/ui
npm ci
# .env.example을 참고해 로컬 .env.local과 필요한 CA를 준비합니다.
npm run db:validate
npm run db:generate
```

`npm ci`는 lock 파일에 기록된 의존성을 설치합니다. 이 프로젝트는 `postinstall`에서도 generate를 실행하며, 위의 `db:generate`는 필요할 때 다시 생성하는 명령입니다. 이미 만들어진 프로젝트에 `prisma init`을 반복하지 않습니다.

새 DB를 준비하는 담당자는 연결 대상을 확인한 뒤 다음 순서로 진행합니다.

```bash
npm run db:migrate
# 관리자 연결로 prisma/runtime-permissions.sql 적용 및 앱 로그인 역할에 그룹 부여
npm run db:check
npm run db:import
```

- `db:migrate`: `prisma migrate deploy`의 프로젝트 별칭입니다. CLI가 `schema=board`를 지정해 migration 이력도 board에 둡니다.
- 권한 설정: `board_runtime`은 로그인 계정이 아닌 권한 그룹입니다. 실제 앱 로그인 계정 생성과 그룹 부여는 별도 관리자 작업이며 SQL 파일이 비밀번호를 만들어 주지는 않습니다.
- `db:check`: 실제 연결 후 게시글·회원 건수를 확인합니다. 이미 migration이 적용되어 있어야 합니다.
- `db:import`: 기본은 dry-run입니다. 원본을 읽고 이관할 건수·연결을 확인하며 DB에 저장하지 않습니다.

실제 import는 쓰기를 멈추고 원본·대상을 확인한 뒤에만 실행합니다. 아래 호스트/DB명은 설명용 자리표시자이며 비밀번호를 넣지 않습니다.

```bash
npm run db:import -- --apply --target DB_HOST/DB_NAME
```

이 프로젝트에서는 원본 백업 후 한 트랜잭션으로 이관하고, 같은 원본은 건너뛰며 다른 원본의 ID 충돌은 덮어쓰지 않고 실패합니다. 이미 연결된 DB에서 매번 다시 이관할 필요는 없습니다.

일상적인 개발 실행은 다음과 같습니다.

```bash
npm run dev
```

## 6. 이번에 실제 진행한 작업

| 단계 | 진행한 일                                     | 확인한 결과                                  |
| ---- | --------------------------------------------- | -------------------------------------------- |
| v9.1 | Prisma·pg 설치, 모델·설정·migration 구성      | board 스키마에 실제 적용                     |
| v9.2 | 게시글 조회·검색·페이징·운영 처리 DB 저장     | 조건 조회·경쟁·실패 rollback 검증            |
| v9.3 | 기존 인증의 계정·세션을 DB에 저장             | 로그인 방식 유지, 두 서버 세션 공유 검증     |
| v9.4 | 원본 백업·이관·별도 DB 복원 검증              | 게시글15·회원2·운영 이력3 및 유효 세션 보존  |
| v9.5 | 관리자 검색·페이지 재방문 시 최신 결과 재조회 | 30초 캐시 재사용과 동일 URL 무조회 문제 수정 |

Supabase CA로 TLS 서버 인증을 확인했고, 앱 계정은 업무 데이터 읽기/쓰기만 허용했습니다. 역할 생성·테이블 생성·RLS 우회 권한은 주지 않았습니다. Supabase Table Editor에서는 **public이 아니라 board 스키마**의 `Post`, `Member`, `ModerationEvent` 등을 확인합니다. 위 건수는 이관 검증 당시 기록이며 이후 사용에 따라 달라질 수 있습니다.

## 7. json-server로 되돌리면?

```diff
- BOARD_STORAGE=postgres
+ BOARD_STORAGE=json
```

서버를 재시작하면 로컬 `db.json`과 인증 파일을 다시 사용합니다. DB 주소를 지울 필요는 없습니다. 다만 **PostgreSQL 전환 후 생긴 데이터는 JSON 파일로 자동 복사되지 않습니다.** 설정만 되돌리면 예전 로컬 데이터가 보이며, 두 저장소는 자동 동기화되지 않습니다. 복구나 재전환에는 별도 데이터 대조가 필요합니다.

## 8. 코드는 이 순서로 읽어 보세요

1. [환경변수 예시](../../ui/.env.example): 저장 방식과 주소의 역할.
2. [저장소 선택](../../ui/src/domain/database.ts): postgresEnabled와 getDatabase.
3. [게시글 저장 분기](../../ui/src/domain/posts/server/repository.ts): JSON/DB 중 선택.
4. [Prisma 연결 생성](../../ui/src/common/server/database.ts): PrismaPg와 PrismaClient.
5. [실제 DB 저장소](../../ui/src/domain/posts/server/postgres-repository.ts): 조회·쓰기 구현.
6. [모델 설계도](../../ui/prisma/schema.prisma)와 [CLI 설정](../../ui/prisma.config.ts): 표와 migration 구성.
7. [이관 CLI](../../ui/scripts/database.ts): 확인·백업·적용 절차.

다음 학습은 **Java + Spring Boot + PostgreSQL API 연결**, 이후 **Docker PostgreSQL + NestJS API 연결**입니다. Prisma 연결이 성공했다고 이 두 단계가 완료된 것은 아닙니다.

## 참고 자료

- [프로젝트 README](../../README.md) · [작업 노트](../notes.md) · [v9 완료 기록](../04-report/features/board-database.report.md)
- [Framework·Server·ORM·MCP와 인증 구분](supabase-auth-guide.md)
- [Prisma init 공식 문서](https://www.prisma.io/docs/cli/v7/init): 초기 파일 준비 명령. 실제 옵션은 설치된 버전의 `npx prisma init --help`로도 확인합니다.
- [Prisma 7 전환 안내](https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7): 연결 설정과 드라이버 어댑터의 변경점.

연결 코드가 블로그마다 다른 이유와 v9.6 보완은 [Prisma 코드 비교 가이드](prisma-review-guide.md)에 정리했습니다.
