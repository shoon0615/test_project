# 여러 메뉴에서 공통 코드를 재사용하기

v9.9 · 2026-12-03. **업무가 바뀌어도 같은 동작은 common에, 메뉴의 규칙은 features에 둡니다.** 파일 수가 적다는 것만으로 좋은 구조는 아닙니다. 여러 화면에서 같은 코드를 다시 작성하지 않고, 변경 위치를 쉽게 찾는 것이 목적입니다.

## 무엇을 공통으로 처리하나요?

| 공통 책임                   | 위치                                                 | 메뉴에서 정하는 것                      |
| --------------------------- | ---------------------------------------------------- | --------------------------------------- |
| 로딩·조회 오류·재시도       | `common/components/feedback/query-boundary.tsx`      | 데이터 UI, 로딩/오류 문구, 조건 변경 키 |
| 캐시가 있는 Query 오류 전달 | `common/lib/query-client.ts`의 `throwQueryError`     | query key·queryFn                       |
| 관리자 인증 오류            | `features/auth/components/admin-access-boundary.tsx` | 보호 레이아웃에서 한 번 사용            |
| 메뉴 링크·현재 메뉴         | `config/navigation.ts`, `common/lib/navigation.ts`   | 실제 경로·이름·아이콘                   |
| HTTP 요청·응답 계약         | `common/lib/http-client.ts`                          | URL·메서드·응답 schema                  |
| JSON 크기·문법·입력 검증    | `common/server/read-json-input.ts`                   | 입력 schema·크기 제한·안내 문구         |
| 쿠키의 secure 판단          | `common/server/request-origin.ts`                    | 기존 프록시/배포 정책                   |
| 폼·필드·표 렌더링           | 기존 `common/components/form`, `table`               | 필드·선택지·열·저장 동작                |

## 보호된 메뉴의 화면 구조

```text
관리자 보호 레이아웃
├ 서버 인증 확인
└ AdminProvider + AdminShell
  └ AdminAccessBoundary (인증 오류면 재로그인까지 콘텐츠 숨김)
    └ 각 메뉴
      ├ 제목·검색·버튼
      └ QueryBoundary
        ├ 데이터 없음 → 공통 로딩
        ├ 일반 실패 → 안내·다시 시도
        └ 성공 → 메뉴별 데이터 UI
```

인증 경계와 Provider의 인증 오류 정책은 메뉴마다 복사하지 않습니다. 일반 조회의 오류/재시도는 각 QueryBoundary 안에서만 처리합니다. 한 영역을 다시 시도해도 다른 영역의 Query 오류를 초기화하지 않습니다.

`QueryBoundary`는 인증 경로나 게시글 타입을 모릅니다. 기본적으로 HTTP 401/403을 상위 인증 경계로 보내며, 다른 정책이 필요하면 `shouldRethrow`로 선택합니다. 보호 Provider에는 `adminQueryDefaults`를 한 번 주입해 일반 조회·저장 Mutation의 인증 오류도 함께 전달합니다. 409/503은 폼 내부에서 처리합니다. **이것은 서버 인가를 대신하지 않습니다.**

## 새 메뉴에서 어떻게 사용하나요?

아래는 가상의 회원 메뉴를 설명하는 예시입니다. 실제 회원 관리 페이지·API는 이번에 만들지 않았습니다.

```tsx
<QueryBoundary resetKeys={[search]} errorMessage="회원 목록을 불러오지 못했습니다.">
  <MemberResults search={search} />
</QueryBoundary>
```

`MemberResults`에서는 `useSuspenseQuery`로 조회한 뒤 `throwQueryError(query)`를 호출하고 데이터를 표시합니다. 캐시가 있는 재조회 오류는 Suspense가 자동으로 던지지 않기 때문에 이 정책을 공유합니다. 로딩과 일반 오류 화면은 다시 만들지 않습니다. [TanStack 공식 설명](https://tanstack.com/query/latest/docs/framework/react/guides/suspense)

검색 조건이 바뀌면 `resetKeys`가 오류 경계를 복구합니다. **같은 조건으로 다시 검색**하는 화면은 요청을 시작한 뒤 선택적인 ref의 `reset()`을 호출합니다. 실제 사용 예시는 [admin-list.tsx](../../ui/src/features/admin-posts/components/admin-list.tsx)에 있습니다. 메뉴에는 경계 라이브러리 내부 state를 노출하지 않습니다.

메뉴 화면·API·권한을 구현한 뒤 `config/navigation.ts`에 경로·이름·아이콘을 등록합니다. 셸은 이를 이용해 링크와 제목을 표시하며, 상세 화면이나 하위 메뉴에서는 가장 구체적인 경로를 선택합니다. `/members`와 `/membership`은 서로 다른 경로로 판정합니다.

## 서버 API에서도 반복을 줄입니다

```ts
const input = await readValidatedJson(request, inputSchema, {
  limit: 8 * 1024,
  message: '입력 형식을 확인해 주세요.'
})
if (!input.ok) return noStoreJson({ error: input.error }, input.status)
// 이후에는 input.data로 해당 메뉴의 업무를 처리합니다.
```

공통 함수는 큰 본문을 413, JSON 문법 오류와 schema 오류를 400으로 구분하고 검증·변환된 데이터만 반환합니다. 관리자 여부·작성자 여부·운영 상태·트랜잭션은 각 서버 기능이 검사합니다. 게시글 API와 운영 API가 이 함수를 함께 사용합니다.

## 공통화하지 않은 부분도 있나요?

- FO와 BO의 시각 표현과 페이지네이션은 다릅니다. 화면 전체를 하나의 거대한 설정 객체로 바꾸지 않았습니다.
- 로그인·게시글·운영의 schema와 권한은 다릅니다. 하나의 CRUD factory로 숨기지 않았습니다.
- 폼은 기존 Form·Field, 표는 DataTable을 그대로 재사용합니다. 공통 모듈을 다시 감싸는 wrapper를 추가하지 않았습니다.
- 삭제·로그아웃의 로컬 요청 상태는 Query 상태와 중복되지 않습니다. 이를 통합하기 위해 FO에 전역 QueryProvider를 새로 넣지 않았습니다.

검사는 가상의 두 메뉴 fixture로 재사용과 격리를 확인하며, 제품에는 실제 메뉴만 표시합니다. 구현은 [QueryBoundary](../../ui/src/common/components/feedback/query-boundary.tsx), [메뉴 테스트](../../ui/tests/unit/navigation.test.ts), [공통 경계 테스트](../../ui/tests/component/query-boundary.test.tsx)에서 볼 수 있습니다.
