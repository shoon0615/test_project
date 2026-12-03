# v9.9.2 · README와 계층 구조 검토

2026-12-03. 검토 범위는 현재 파일 배치·정적 import·ESLint 규칙·README입니다. 새 기능이나 저장소 변경, 원격 DB 작업은 포함하지 않습니다.

## 확인 결과

**전체 배치는 유지하고 폼 전용 정의 한 곳을 옮겼습니다.** common·config의 상위 업무 의존이나 feature 간 직접 참조는 검토 범위에서 발견하지 못했습니다. 다만 로그인 화면에서만 쓰는 loginFormSchema가 domain에 있어 사용하는 폼 파일로 옮겼습니다. README의 v8 현재 표시·JSON 전용 설명·누락된 API/DB/테스트 경로도 수정했습니다.

| 계층                         | 실제 책임                                                | 판단                                              |
| ---------------------------- | -------------------------------------------------------- | ------------------------------------------------- |
| `app`                        | 라우트·HTTP·서버 인증 확인·화면과 공급자 조합            | app 전용 셸·테마·목록 조합을 이곳에 유지          |
| `features`                   | 특정 사용 작업의 UI·HTTP 요청·URL/Query·서버 화면 어댑터 | FO/BO 차이는 유지하고 공유 계약은 domain에서 참조 |
| `domain`                     | 공유 모델·소유권·공개/운영 저장·회원/관리자 세션·이관    | 모델과 영속성 구현을 함께 두는 현재 규약에 부합   |
| `common`                     | 업무에 독립적인 UI·HTTP·JSON·Query·DB Client 기반        | 업무 이름·경로·권한 규칙은 호출자가 주입          |
| `config`                     | 경로·메뉴 메타데이터·환경 검증·서버 설정                 | 실제 업무 실행이나 화면 렌더링을 하지 않음        |
| `generated/prisma`           | schema에서 생성된 Client                                 | 자동 생성하며 직접 편집하지 않음                  |
| `scripts`, `prisma`, `tests` | 운영 CLI·DB 정의/변경·검증                               | 화면 기능과 분리되어 있음                         |

## 헷갈리기 쉬운 경계

- `common/server/database.ts`는 연결 생성·풀 재사용을, `domain/database.ts`는 설정과 공유 연결의 조합을 담당합니다. 둘은 같은 책임을 중복 구현하지 않습니다. 단, 생성 Client가 프로젝트 schema에 연결되므로 common 전체가 독립 패키지인 것은 아닙니다.
- `domain/auth/server`는 Next.js cookies와 저장소를 사용합니다. 이 프로젝트의 domain은 프레임워크와 분리한 순수 DDD 모델 계층을 뜻하지 않습니다. 현재 기능 규모에서 이들을 다시 여러 계층으로 나누지는 않았습니다.
- `loginFormSchema`의 displayName은 로그인/가입 화면을 하나의 폼으로 처리하기 위한 입력 모양입니다. 업무 공통 규칙이 아니므로 `AccountForm`의 비공개 상수로 옮겼습니다. 서버·클라이언트가 공유하는 credentialsSchema·signupSchema와 타입은 domain에 남기며 실제 검증 동작은 같습니다.
- `features/*/api`는 브라우저 요청 함수이고 `app/api`는 서버 진입점입니다. 화면 경계의 401/403 처리는 UX이며 서버의 인증·소유권·운영 권한 검사를 대신하지 않습니다.
- 관리자 서버 조회는 `features/admin-posts/server`에서 JSON/DB 조회와 목록 표시용 변환을 조합합니다. 실제 SQL·트랜잭션은 `domain/posts/server/postgres-repository.ts`에 있습니다. 향후 Spring Boot/NestJS 전환에서 저장 방식 선택의 중복이 커지면 저장소 진입점을 통합할 후보입니다. 이번에는 기능 호출 구조를 바꾸지 않았습니다.
- `domain/import/server`는 회원·게시글 원본의 검증과 이관 규칙입니다. 실행 인자·백업·CLI 출력은 `scripts/database.ts`에 남아 있습니다.

## 점검 방법과 범위

생성 코드를 제외한 TypeScript/TSX 105개(app29/common28/config4/domain13/features31)의 정적 import/export 경로를 대조했습니다. 관찰한 계층 간 방향은 `app → features/domain/common/config`, `features → domain/common/config`, `domain → common/config`입니다. 32개 use-client 진입점에서 정적 import/export로 도달하는 server-only 파일은 발견하지 못했습니다. 이 정적 점검은 동적 실행이나 전체 보안 감사의 보증이 아닙니다.

ESLint는 common/config의 상위 의존, domain의 app/features/UI 의존, feature 간 직접 참조, 순환 참조를 검사합니다. 기존 `architecture/client-boundary` 규칙은 use-client 파일의 **직접** 서버 경로 import 검사입니다. 이 규칙 하나가 모든 간접 import를 차단한다고 설명하지 않습니다.

앱 타입 검사(`tsc --noEmit`)·테스트 타입 검사·lint, Vitest 50개와 기존 아키텍처 테스트 2개가 통과했습니다. 아키텍처 테스트는 Playwright runner를 사용하지만 브라우저를 띄우지 않는 ESLint 계약 검사입니다. README의 주요 경로 49개와 README/검토 문서의 로컬 링크가 실제로 존재함을 확인했고 변경 파일 Prettier·`git diff --check`도 통과했습니다.

코드 변경은 동일한 폼 schema의 위치 이동뿐이며 API·DB·인증 동작은 바꾸지 않습니다. 이번에는 운영 빌드·HTTP·실제 브라우저·DB 통합 검사를 반복하지 않았습니다. 앞선 샘플 작업의 빌드 환경 제한은 [기록](../03-analysis/board-samples.analysis.md)에 남아 있습니다.
