# bkit-codex 설치와 사용법

bkit-codex는 Codex에서 **계획 → 설계 → 구현 → 검증 → 정리** 순서로 기능을 개발하도록 도와주는 도구입니다. 각 단계에서 만든 문서를 저장하고, 다음 작업을 시작할 때 어디까지 진행했는지 확인할 수 있습니다. [bkit-codex 공식 저장소](https://github.com/ww-w-ai/bkit-codex)

## 1. 프로젝트에 설치하기

공식 설치 요건은 Codex CLI 0.100.0 이상, Node.js 20 이상, Git입니다. 이 게시판 자체의 Node.js 실행 요건은 [README](../README.md)에 따릅니다. [bkit-codex 공식 설치 가이드](https://github.com/ww-w-ai/bkit-codex/blob/main/docs/installation.md)

저장소 루트에서 아래 명령을 실행하면 `side/board`에 프로젝트 단위로 설치됩니다. 현재 작업 환경에는 이미 v1.0.1을 설치했으므로, 새 환경에서 설정할 때 이 절차를 사용하세요.

```bash
cd side/board
codex --version
node --version
git --version
```

공식 스크립트를 파일로 내려받습니다.

```bash
curl -fsSL https://raw.githubusercontent.com/ww-w-ai/bkit-codex/main/install.sh -o /tmp/bkit-codex-install.sh
```

파일 내용을 확인하고 실행합니다. 기존 Next.js 지침이 담긴 `AGENTS.md`를 보존하려면 설치 스크립트를 기본 옵션으로 실행합니다.

```bash
bash /tmp/bkit-codex-install.sh
codex mcp list
```

목록에 `bkit`이 활성화되어 있는지 확인합니다. 이번 설치에서 스킬 27개가 연결됐고, MCP 서버가 도구 16개를 반환했습니다.

| 경로 | 역할 |
| --- | --- |
| `.bkit-codex/` | 설치한 bkit 코드와 템플릿 |
| `.agents/skills/` | Codex에서 실행할 수 있는 스킬의 링크 |
| `.codex/config.toml` | Codex가 bkit MCP 서버를 실행하는 설정 |
| `docs/01-plan/` 등 | 기능별 계획·설계·분석·완료 문서를 보관하는 위치 |

**스킬**은 Codex가 따라갈 작업 안내입니다. **MCP 서버**는 bkit의 진행 상태 조회나 단계 기록 같은 기능을 Codex에서 호출할 수 있게 연결합니다.

설치 폴더, 스킬 링크, MCP 설정과 bkit의 로컬 상태·메모리 파일은 Git에서 제외합니다. 새 작업 환경에서는 설치 스크립트로 다시 생성합니다. 팀에서 공유할 계획·설계·검증 Markdown 문서는 저장소에 추가할 수 있습니다.

## 2. 설치 상태 확인하기

`side/board`를 작업 폴더로 새 Codex 세션을 시작합니다. 아래 명령은 **Codex 대화 입력창**에 넣습니다.

```text
$pdca status
```

현재 진행 중인 기능과 단계를 확인할 수 있습니다. 처음 접근했을 때 활성 기능이 0개라면, 다음 절의 `plan`으로 작업을 등록하면 됩니다. Codex에서 bkit을 찾지 못하는 경우 프로젝트 폴더에서 `codex mcp list`로 설치 상태를 확인하고, 그 폴더를 기준으로 세션을 다시 시작합니다.

## 3. v7.1 관리자 게시글 목록 예시

이 예시의 기능 이름은 `bo-post-list`입니다. 계획부터 완료 보고까지 같은 이름을 써야 bkit이 하나의 작업으로 추적할 수 있습니다.

| 순서 | Codex에 입력할 명령 | 게시판에서 하는 일 |
| --- | --- | --- |
| 1. Plan · 계획 | `$pdca plan bo-post-list` | 관리자 게시글 목록의 범위와 완료 기준을 정합니다. |
| 2. Design · 설계 | `$pdca design bo-post-list` | 화면 구성, 목록 데이터, 검색·페이징 동작과 테스트 방법을 정합니다. |
| 3. Do · 구현 | `$pdca do bo-post-list` | 설계를 바탕으로 코드 작업을 진행합니다. |
| 4. Check · 검증 | `$pdca analyze bo-post-list` | 실제 코드와 설계를 비교해 빠진 항목을 찾습니다. |
| 5. Act · 보완 | `$pdca iterate bo-post-list` | 차이가 있을 때 보완한 뒤 다시 검증합니다. |
| 6. Report · 정리 | `$pdca report bo-post-list` | 구현 결과와 검증 내용을 보고서로 남깁니다. |

예를 들어 계획 단계에서 **«관리자가 게시글의 제목·작성자·작성일을 확인할 수 있다»**를 완료 기준으로 정했다면, 설계 단계에서 표의 열을 정의합니다. 구현 후에는 실제 화면에 세 값이 표시되는지 확인합니다. 중간에 어디까지 했는지 보려면 `$pdca status`, 다음 단계가 무엇인지 확인하려면 `$pdca next`를 입력합니다.

bkit의 설계 일치 분석과 실제 실행 검증을 함께 사용합니다. 코드 구현 뒤에는 게시판의 `npm test`와 `npm run typecheck`를 실행하고, 화면 동작은 브라우저에서 확인한 결과를 보고서에 남깁니다.

**Git 브랜치** · v7.1과 v7.2는 `feature/side-bo-ui-v7` 브랜치에서 진행합니다. 각 작업은 bkit 기능 이름으로 구분하고 Git에서는 커밋으로 기록합니다.
