# v7.3 관리자 목록 조회 설계

서버와 API는 동일한 조건 파싱·조회 함수를 사용한다. URL은 `q`, `author` (`all`, `assigned`, `unassigned`), `sort` (`title`, `author`, `createdAt`), `order` (`asc`, `desc`), `page`를 사용한다. 기본값은 전체 작성자, 작성일 내림차순, 첫 페이지다. 잘못된 값은 기본값으로 보정한다.

서버가 첫 결과를 렌더링하고 클라이언트는 같은 조건을 TanStack Query 키로 사용한다. 검색 폼은 React Hook Form과 Zod를 이용하며 조건 제출과 정렬 변경은 페이지 번호를 초기화한다. 기존 MUI Table과 번호형 페이지 이동을 유지한다. 관리자 API는 운영 기본 설정에서 404를 반환한다.
