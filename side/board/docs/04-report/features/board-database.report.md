# v9 · Prisma + Supabase PostgreSQL 완료 기록

2026-12-02. 기존 인증과 API를 유지하면서 서버 저장소를 Prisma/PostgreSQL로 전환했다. 로컬 `.env.local`의 `BOARD_STORAGE=postgres`를 설정했다. 실행 중인 개발 서버는 재시작해야 변경을 읽는다.

## 실제 결과

- CA 인증서·verify-full로 Supabase pooler TLS 서버 인증을 확인했다.
- board 스키마에 업무 테이블과 Prisma migration 이력을 저장했다. 공개 API 역할은 schema 접근 불가이며, 앱 계정은 DML만 가능하다. migration 관리 계정과 앱 계정은 분리했다.
- 원본 게시글15·회원2·운영 이력3·유효 회원/관리자 세션 각1을 이관했다. ID·작성자·시각·해시·내용을 대조했고 원본 fingerprint는 변하지 않았다. 동일 원본 재실행은 건너뛴다.
- 실제 백업을 별도 임시 PostgreSQL에 복원해 fingerprint·건수·회원 해시를 확인했다.
- 실제 Supabase를 연결한 Chromium→Next API→Prisma 흐름에서 가입·게시글 조회/작성/삭제·두 서버 세션 공유를 확인하고 fixture를 정리했다. 원래 데이터15글/2회원이 남아 있다.

## 검증과 리뷰

기본 Turbopack build·typecheck·lint 통과. 최종 순차 실행에서 격리 DB9·HTTP3·환경설정3 통과. 동시 검사 중 HTTP20초 timeout과 DB 브라우저 UI5초 대기 실패가 있었으나 제품 코드나 timeout을 바꾸지 않고 순차 재실행에서 통과했다. 이전 전체 JSON 브라우저20 통과 기록도 유지한다.

최종 별도 연결 리뷰는 Critical/Important 없음. Minor인 부모 환경 변수 의존성을 제거하고 잘못된 설정 거부와 유효한 dry-run을 대조했다. bkit 로컬 pre-write·analyze·complete 핸들러와 Superpowers 실행/검증/리뷰 절차를 사용했다. 초기 모든 쓰기에 pre-write를 호출한 것은 아니며, bkit 자동 분석 점수를 실행 증거로 사용하지 않았다.

## 다음 단계

1. Java + Spring Boot + PostgreSQL API 연결: API 계약·인증 전달·서버 인가 책임·DB 소유 범위를 먼저 설계한다.
2. Docker PostgreSQL + NestJS API 연결: 별도 백엔드 경계와 같은 게시판 계약을 적용한다. 이번 테스트용 Docker PostgreSQL은 이 단계의 완료를 뜻하지 않는다.

배포는 수행하지 않았다. v9.1~v9.6의 코드·검증·학습 문서는 v9.6 커밋 대상으로 정리했으며 실제 Git 반영 결과는 브랜치 이력에서 확인한다. 기존 배포/테스트 로드맵과 운영 권한 세분화·계정 복구 등 보류 사항도 유지한다. Supabase Auth 유출 비밀번호 보호 경고는 기존 자체 인증을 Supabase Auth로 교체하지 않았으므로 설정을 변경하지 않았다. 이력 테이블의 RLS 무정책 INFO는 의도한 기본 거부다.

[설계 대조와 상세 증거](../../03-analysis/board-database.analysis.md) · [학습 노트](../../notes.md) · [연결 방식과 인증 학습](../../temp/supabase-auth-guide.md)

## v9.6 커밋 전 최종 검증

최신 npm test(빌드·TypeScript·HTTP3), 전체 Playwright/계약24, lint·형식/공백 검사 통과. 격리 PostgreSQL12 통과 기록 유지. 커밋 전 전체 검사에서 발견한 초기화 전 검색 버튼 활성 상태는 별도 실패 테스트 후 폼 준비 시 활성화하도록 보완했고, 최종 전체24개 통과를 확인했다. DB 데이터·인증 파일·비밀·백업·외부 bkit 사본은 커밋 대상에서 제외한다.
