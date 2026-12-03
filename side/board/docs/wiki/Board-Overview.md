# 기본 게시판 · side/board

이 페이지는 저장소의 **실제 구현인 `side/board`**를 안내합니다. 기존 `Board-CRUD` 페이지는 별도의 학습 예제이며 기능 범위가 다를 수 있습니다.

Next.js 화면·API, Prisma + Supabase PostgreSQL, 자체 회원/관리자 세션을 사용합니다. 공개 목록·검색·페이징, 회원 가입/로그인, 작성자 수정/삭제, 관리자 검색·숨김/복구·운영 이력을 제공합니다.

## 처음 읽는 순서

1. [README: 실행·현재 구조](https://github.com/shoon0615/test_project/blob/main/side/board/README.md)
2. [작은 샘플: 화면 → 요청 → 테스트](https://github.com/shoon0615/test_project/blob/main/side/board/docs/temp/sample-guide.md)
3. [폴더 역할과 구조 검토](https://github.com/shoon0615/test_project/blob/main/side/board/docs/03-review/architecture-review.md)
4. [테스트 도구와 예시](https://github.com/shoon0615/test_project/blob/main/side/board/docs/temp/testing-guide.md)
5. [v10 배포·운영 마무리 상태](https://github.com/shoon0615/test_project/blob/main/side/board/docs/releases/v10-guide.md)

## 실행과 검사

```bash
cd side/board
npm ci
npm run test:sample
npm run dev
```

샘플 테스트는 DB 없이 실행됩니다. 개발 앱은 환경 설정에 따라 JSON 또는 PostgreSQL을 사용합니다. DB 연결·관리자 설정은 README를 따르고 비밀번호·쿠키·연결 주소는 Wiki나 Issue에 올리지 않습니다.

## 개발·배포 흐름

`dev`에서 버전 작업 브랜치를 만들고, 검증 후 dev에는 **Create a merge commit**으로 상세 이력을 남깁니다. 운영 main에는 **Squash and merge**로 배포 단위 한 커밋을 반영합니다. main을 dev에 다시 병합해 다음 배포의 기준점을 동기화합니다. Vercel은 main의 `side/board`를 배포합니다.

[브랜치·CI 안내](https://github.com/shoon0615/test_project/blob/main/side/board/docs/releases/ci-guide.md) · [운영 게시판](https://side-board.vercel.app)

문서의 원본은 저장소의 README·docs입니다. Wiki는 원본을 찾는 안내로 유지합니다. Java/Spring Boot/PostgreSQL, 이후 Docker PostgreSQL/NestJS는 첫 배포 뒤의 후속 학습 계획입니다.
