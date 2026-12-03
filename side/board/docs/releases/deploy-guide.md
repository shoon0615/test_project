# v10.3 · Vercel 배포

배포는 로컬에서 실행한 게시판을 외부 HTTPS 주소에서도 사용할 수 있게 만드는 단계입니다. 자동 검사 성공과 배포 성공은 구분합니다.

## 배포 대상

| 항목                 | 설정                                            |
| -------------------- | ----------------------------------------------- |
| Vercel 팀 / 프로젝트 | `shoon0615s-projects` / `side-board`            |
| 저장소 / 운영 브랜치 | `shoon0615/test_project` / `feature/side-fo-ui` |
| Root Directory       | `side/board`                                    |
| Framework / Node     | Next.js / 22.x                                  |
| 설치 / 빌드          | `npm ci` / `npm run build`                      |
| 함수 지역            | 서울 `icn1`                                     |

처음에는 Preview 자동 배포를 끕니다. 별도 테스트 DB를 준비하기 전에는 Preview에 운영 DB 값을 복사하지 않습니다. Production 브랜치는 Settings → Environments → Production → Branch Tracking에서 확인합니다. 저장소의 기본 `main`과 다릅니다.

## Production 환경 변수

| 변수                                        | 넣을 값                                                   |
| ------------------------------------------- | --------------------------------------------------------- |
| `BOARD_STORAGE`                             | `postgres`                                                |
| `DATABASE_URL`                              | 기존 앱용 최소 권한 연결 주소. `sslmode=verify-full` 유지 |
| `BOARD_DATABASE_CA`                         | Supabase CA 파일의 PEM 전체 내용. 실제 줄바꿈 유지        |
| `BOARD_ADMIN_USER` / `BOARD_ADMIN_PASSWORD` | 운영 관리자 계정과 비밀번호                               |

DB 주소와 관리자 자격 증명은 Secret/Sensitive로 저장합니다. `NEXT_PUBLIC_`를 붙이거나 Git에 커밋하지 않습니다. `DIRECT_URL`은 migration용이므로 앱 실행 환경에는 필요하지 않습니다. 배포 빌드에서 migration을 자동 실행하지 않습니다.

로컬 `sslrootcert=/home/...` 경로는 Vercel에 없으므로 배포 주소에서 제거합니다. 앱은 `BOARD_DATABASE_CA`를 pg의 CA로 전달하고 인증서·호스트 검증을 유지합니다. 이 변수를 쓰지 않는 로컬 환경은 기존 인증서 파일 방식을 그대로 사용합니다. 인증서를 바꾸면 새 배포 또는 서버 재시작이 필요합니다.

## 확인 순서

1. 배포할 커밋의 CI 성공과 위 설정을 확인합니다.
2. 해당 커밋으로 Production 빌드를 배포합니다.
3. 외부 URL에서 목록·상세, 회원 가입/로그인, 글 작성/수정/삭제, 관리자 숨김/복구를 확인합니다. 검증용 글은 정리하고 기존 글은 변경하지 않습니다.
4. URL·커밋·결과를 [v10 가이드](v10-guide.md)에 기록합니다.

Vercel 인증 화면이 나타나면 앱 로그인과 별개인 Deployment Protection 설정을 확인합니다. 보호된 상태에서 검증한 결과를 공개 접속 성공으로 기록하지 않습니다.

참고: [Vercel 운영 브랜치](https://vercel.com/docs/git#production-branch), [환경 변수](https://vercel.com/docs/environment-variables), [Supabase TLS 연결](https://supabase.com/docs/guides/database/connecting-to-postgres).

## 현재 확인 결과

운영 주소는 https://side-board.vercel.app 입니다. 커밋 `f47825f0`의 Production 배포가 `READY`이며, 일반 HTTP 요청으로 홈 200·게시글 목록 API 200·비로그인 관리자 API 401을 확인했습니다. 관리자 변수는 등록됐지만 실제 관리자 로그인과 회원/게시글 변경 흐름은 추가 검증이 필요합니다.
