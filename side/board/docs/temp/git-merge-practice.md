# v6·v7을 FO 브랜치에 병합하기

이 문서는 게시판의 Git 병합을 직접 연습할 수 있도록 작성했습니다. 아래 상태는 작성 시점 기준입니다. 명령은 저장소 루트 `/home/vscode/test_project`에서 실행하고, 각 단계의 결과를 확인한 뒤 다음 단계로 넘어가세요.

> 실제 `feature/side-fo-ui` 병합은 이미 완료되었습니다. 아래 명령은 당시 절차를 설명하는 기록이므로 실제 브랜치에 그대로 반복하지 말고, 연습하려면 별도의 연습 브랜치를 만드세요. 실제 병합에는 v6과 v7을 차례로 합친 뒤 백업의 통합 결과와 관리자 인증도 반영했습니다.

## 현재 브랜치

| 브랜치 | 역할과 기준 커밋 |
| --- | --- |
| `feature/side-fo-ui` | v6과 v7을 합칠 대상. 현재 `c079ab08` |
| `feature/side-fo-ui-v6-refactor` | 사용자 게시판 v6.1~v6.4. 현재 `a2c5a4e3` |
| `feature/side-bo-ui-v7` | 관리자 목록 v7.1~v7.3. 현재 `6ed18049` |
| `backup/side-bo-ui-v7-merge-b1fca22b` | 이전에 v7에 v6을 합친 결과와 독립 관리자 로그인 작업의 백업. `b1fca22b` |

v7 브랜치는 이전 병합 전으로 되돌렸습니다. 백업 브랜치에는 이전 병합 커밋이 그대로 있으므로 작업이 삭제된 것은 아닙니다. 이 백업에는 v6과 v7이 이미 함께 들어 있으므로, 두 브랜치를 각각 병합하는 연습에서는 **백업 브랜치를 병합 대상으로 사용하지 않습니다.**

현재 `side/board/db.json`에는 커밋하지 않은 로컬 게시글 변경이 있고, `frontend/test/bkit_temp/.bkit-codex`에도 별도 변경이 있습니다. 이 파일들은 병합 작업에 포함하지 않습니다. 브랜치 전환이나 병합이 로컬 변경과 충돌한다고 Git이 중단하면 강제로 덮어쓰지 말고 먼저 변경 내용을 안전하게 보관하세요.

## Git 용어

- **브랜치**는 특정 커밋을 가리키는 이름입니다. 브랜치를 이동해도 다른 브랜치가 가리키는 커밋은 그대로 남습니다.
- **병합 대상**은 현재 체크아웃한 브랜치입니다. `git merge 다른브랜치`는 현재 브랜치에 다른 브랜치의 변경을 가져옵니다.
- **충돌**은 양쪽의 변경을 Git이 자동으로 합칠 수 없는 경우입니다. 파일을 직접 검토하고 해결했다고 표시해야 합니다.
- **병합 커밋**은 두 흐름의 부모 커밋을 기록합니다. 커밋은 로컬 기록이며 `push`와 별개입니다.

## 1. 시작 전 상태 확인

```bash
git status --short --branch
git branch -vv
git log --graph --oneline --decorate --all -20
```

현재 브랜치, 로컬 변경, 각 브랜치의 위치를 확인합니다. 다른 작업의 수정 사항을 무심코 포함하지 않도록 `git add .`는 피합니다. 병합 전 변경 내용을 확인하려면 `git diff -- side/board/db.json`을 사용할 수 있습니다.

## 2. 병합 대상 브랜치로 이동

```bash
git switch feature/side-fo-ui
git status --short --branch
```

출력에 `feature/side-fo-ui`가 나타나는지 확인합니다. 로컬 변경 때문에 이동이 거부되면 변경을 덮어쓰지 말고 멈춥니다. 이 브랜치는 원격 추적 브랜치가 있으므로, 추후 push 전에는 원격과의 차이도 확인해야 합니다. 여기서는 push하지 않습니다.

## 3. v6 병합

```bash
git merge --no-ff --no-commit feature/side-fo-ui-v6-refactor
git status
```

`--no-ff`는 병합 커밋을 만들 수 있도록 하고, `--no-commit`은 결과를 살펴볼 시간을 줍니다. 충돌이 없다면 변경 내용을 확인한 후 병합 커밋을 만듭니다.

```bash
git diff --cached --stat
git diff --cached --check
git commit -m "병합: 사용자 게시판 v6 적용"
```

충돌이 있다면 아래 **충돌 해결**을 먼저 진행합니다.

## 4. v7 병합

같은 `feature/side-fo-ui` 브랜치에서 실행합니다.

```bash
git merge --no-ff --no-commit feature/side-bo-ui-v7
git status
```

v6과 v7은 같은 v5에서 따로 개발했으므로 `package.json`, 잠금 파일, 테스트, 스타일, 문서 등에 충돌이 생길 수 있습니다. 한쪽 파일 전체를 무조건 선택하지 말고 FO와 BO의 기능을 모두 살려 해결합니다. 두 UI 라이브러리의 전역 스타일이 서로 영향을 주는지도 확인합니다.

## 충돌 해결

1. `git status`에서 충돌 파일을 확인합니다.
2. 충돌 파일에서 `<<<<<<<`, `=======`, `>>>>>>>` 사이의 양쪽 내용을 읽고 필요한 내용을 합칩니다. 표시 줄은 모두 제거합니다.
3. 해결한 파일만 `git add 경로`로 스테이징합니다. 로컬 게시글 파일은 추가하지 않습니다.
4. `git status`에 미해결 파일이 없는지, `git diff --cached --check`에 오류가 없는지 확인합니다.
5. 병합을 취소해야 한다면 `git merge --abort`를 사용합니다. 병합 시작 전부터 있던 로컬 변경은 소중하므로, 취소 전에도 `git status`를 확인합니다.

`package-lock.json` 충돌은 `package.json`에서 필요한 의존성을 먼저 합친 뒤 프로젝트에서 `npm install`로 잠금 파일을 다시 만들고 변경을 검토하는 방법을 사용할 수 있습니다. 이 명령은 패키지를 설치하고 잠금 파일을 변경합니다.

## 5. 실행과 검증

```bash
cd side/board
npm ci
npm run typecheck
npm test
npm run dev
```

`npm ci`는 잠금 파일을 기준으로 `node_modules`를 다시 설치합니다. `db.json`은 건드리지 않습니다. 게시글 작성·수정·삭제, 로그인, 관리자 검색·정렬·페이지 이동도 브라우저에서 확인하세요. 포트 3000·3001이 이미 사용 중이면 기존 서버를 확인한 뒤 실행합니다.

검증을 마쳤으면 저장소 루트로 돌아가 병합할 파일을 확인하고 커밋합니다.

```bash
cd ../..
git status --short
git diff --cached --check
git commit -m "병합: 사용자 게시판과 관리자 목록 통합"
git log --graph --oneline --decorate -15
```

이때 `db.json`과 다른 폴더의 로컬 변경이 커밋에 들어가지 않았는지 확인하세요. 커밋 후에도 push는 별도로 요청하거나 직접 실행해야 합니다.

## 이전 관리자 로그인 작업 확인

기존 병합에서 만든 독립 관리자 로그인과 리다이렉트 수정은 현재 v7에는 없습니다. 백업에서 읽을 수 있습니다.

```bash
git show --stat backup/side-bo-ui-v7-merge-b1fca22b
git diff feature/side-bo-ui-v7 backup/side-bo-ui-v7-merge-b1fca22b -- side/board/src/app/admin side/board/src/app/api/admin side/board/src/features/admin-posts
```

백업의 병합 커밋에는 FO 병합과 관리자 인증 변경이 함께 들어 있으므로 그대로 cherry-pick하면 별도 충돌이나 중복 변경이 생길 수 있습니다. v6·v7 병합을 끝낸 뒤 차이를 검토해 관리자 인증 변경을 별도로 다시 적용하고 테스트하세요.
