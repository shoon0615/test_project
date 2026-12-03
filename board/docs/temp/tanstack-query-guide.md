# TanStack Query는 언제 쓰나요?

**사용자 화면(FO)에서도, 관리자 화면(BO)에서도 쓸 수 있습니다.** 두 화면 모두 **브라우저가 서버에서 받은 결과를 기억하고 재사용하며 제때 갱신해야 하는지**를 기준으로 판단합니다.

지금 게시판의 공개 목록은 Next.js 서버가 그려 줍니다. 이후 사용자 화면에 북마크가 생겨 **상세 화면의 버튼**과 **내 북마크 목록**을 함께 갱신해야 한다면, 그 기능부터 TanStack Query를 도입할 이유가 생깁니다.

## 1. 서버 데이터와 화면 상태

검색창에 `react`를 입력하고 글을 찾는 상황을 생각해 봅시다.

| 무엇을 다루나요?        | 게시판 예                                 | 어디에서 관리하나요?                                           |
| ----------------------- | ----------------------------------------- | -------------------------------------------------------------- |
| 화면 상태               | 글쓰기 창을 열었는지                      | React의 `useState`                                             |
| 폼 상태                 | 저장 전에 입력 중인 제목과 본문           | React Hook Form                                                |
| 주소로 공유할 조회 조건 | `/?q=react&page=2`의 검색어와 페이지 번호 | URL                                                            |
| 서버 데이터             | 그 조건에 맞는 게시글 목록과 전체 건수    | 서버에서 조회하고, 필요하면 TanStack Query로 브라우저에서 관리 |

**서버 데이터**는 서버가 보관하는 데이터입니다. 다른 사용자가 새 글을 쓰면, 내 화면이 이전에 받아 둔 목록은 그 사실을 아직 모릅니다. TanStack Query는 이처럼 **이미 받아 둔 결과를 언제 보여 주고 언제 다시 요청할지** 관리하는 React 라이브러리입니다. React Query라고도 부르며, 설치 패키지는 `@tanstack/react-query`입니다. [TanStack Query 빠른 시작](https://tanstack.com/query/latest/docs/framework/react/quick-start)

## 2. 조회 결과를 기억하는 방법

다음 방문에서 재사용할 수 있도록 조회 결과를 잠시 보관하는 것을 **캐시**라고 합니다. TanStack Query는 각 조회를 **쿼리 키**로 구분합니다.

```tsx
["posts", { q: "react", page: 1 }][("posts", { q: "react", page: 2 })][
  ("posts", { q: "next", page: 1 })
];
```

셋은 서로 다른 결과입니다. `queryFn`이 검색어와 페이지에 따라 결과를 바꾼다면, 그 값도 `queryKey`에 포함합니다. 그래야 `next`를 찾았을 때 `react` 검색 결과를 가져오는 식으로 캐시를 섞지 않습니다. [쿼리 키 공식 가이드](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys)

> 1페이지 조회 → 1페이지 결과를 캐시에 보관 → 2페이지 조회 → 다시 1페이지 → 남아 있는 1페이지 결과를 재사용

결과가 캐시에 있더라도 **다시 확인할 시점**이 올 수 있습니다. 예를 들어 `staleTime: 30_000`은 조회한 결과를 30초 동안 신선하게 간주한다는 설정입니다. 30초가 지났다고 결과가 곧바로 지워지거나 요청이 자동으로 예약되는 것은 아닙니다. 결과가 오래됐다고 표시되고, 컴포넌트가 다시 나타나거나 브라우저 탭에 돌아오는 등의 시점에 설정에 따라 재조회할 수 있습니다. [TanStack Query의 기본 동작](https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults)

## 3. 현재 게시판에서 서버 조회가 잘 맞는 이유

현재 게시판에서 페이지를 이동하면 **URL이 바뀌고 Next.js 서버가 새 목록을 만들어** 보냅니다. 글을 쓰면 폼이 게시글 API에 저장 요청을 보내고 목록으로 돌아와 `router.refresh()`로 서버 화면을 갱신합니다.

```text
/?q=react&page=2 열기
  → Next.js 페이지가 searchParams에서 검색어와 페이지를 읽음
  → 서버가 게시글 5개와 전체 건수를 조회
  → 목록과 페이징을 화면에 표시
```

이 구조만으로 새로고침, URL 공유, 검색 결과와 페이지 이동을 지원합니다. 실제 조회는 [목록 페이지](../../ui/src/app/%28board%29/page.tsx)에서, 저장 후 갱신은 [글쓰기 컴포넌트](../../ui/src/features/posts/components/post-writer.tsx)에서 확인할 수 있습니다.

**같은 데이터로 글 목록과 전체 건수를 보여 준다면, 두 값이 함께 갱신되는지 확인하세요.** 예를 들어 목록만 브라우저에서 다시 가져오고 전체 건수는 서버 컴포넌트가 예전에 그린 값을 그대로 쓰면, 목록에는 새 글이 나타났는데 건수는 이전 값일 수 있습니다. TanStack Query를 붙일 때는 해당 기능의 목록과 건수를 어느 쪽에서 갱신할지 함께 결정합니다. [TanStack Query의 서버 렌더링과 데이터 관리 가이드](https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr#data-ownership-and-revalidation)

## 4. FO 실무 예시 · 북마크 하나로 이해하기

게시글 상세에서 **북마크 버튼**을 누르면 **내 북마크 목록**에도 그 글이 들어가야 합니다. 두 화면이 한 번 받은 결과를 브라우저에서 다시 사용한다면, 저장 성공 후 관련 조회가 새 데이터를 가져오도록 알려 줍니다.

```text
북마크 버튼 클릭
  → 서버에 저장 요청
  → 서버가 성공 응답
  → 해당 글의 북마크 상태와 내 북마크 목록을 갱신 대상으로 표시
  → 현재 화면에서 사용하는 조회는 다시 요청하고, 다른 화면은 다시 열 때 재조회할 수 있음
```

아래 코드는 **북마크 API를 만든 뒤 사용할 예시**입니다. 현재 게시판에는 북마크 API와 TanStack Query 설정이 없습니다. 예제를 적용할 때는 `QueryClientProvider`로 해당 컴포넌트를 감싸고, 다음 세 엔드포인트를 연결합니다. [설정과 기본 사용법](https://tanstack.com/query/latest/docs/framework/react/quick-start)

| 요청                       | API가 제공하는 동작                                      |
| -------------------------- | -------------------------------------------------------- |
| `GET /api/me/bookmarks/42` | 현재 회원의 상태를 `{ "bookmarked": false }` 형태로 반환 |
| `PUT /api/me/bookmarks/42` | 현재 회원의 42번 글을 북마크에 추가                      |
| `GET /api/me/bookmarks`    | 현재 회원의 북마크 목록 반환                             |

```tsx
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export function BookmarkButton({
  memberId,
  postId,
}: {
  memberId: string;
  postId: string;
}) {
  const queryClient = useQueryClient();
  const listKey = ["my-bookmarks", memberId] as const;
  const statusKey = ["bookmark-status", memberId, postId] as const;
  const url = "/api/me/bookmarks/" + encodeURIComponent(postId);

  const status = useQuery({
    queryKey: statusKey,
    queryFn: async (): Promise<{ bookmarked: boolean }> => {
      const response = await fetch(url);
      if (!response.ok) throw new Error("북마크 상태를 불러오지 못했습니다.");
      return response.json();
    },
  });

  const addBookmark = useMutation({
    mutationFn: async () => {
      const response = await fetch(url, { method: "PUT" });
      if (!response.ok) throw new Error("북마크를 저장하지 못했습니다.");
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: statusKey }),
        queryClient.invalidateQueries({ queryKey: listKey }),
      ]);
    },
  });

  if (status.isPending) return <p>북마크 상태 확인 중…</p>;
  if (status.isError) return <p role="alert">{status.error.message}</p>;

  return (
    <>
      <button
        type="button"
        disabled={status.data.bookmarked || addBookmark.isPending}
        onClick={() => addBookmark.mutate()}
      >
        {status.data.bookmarked ? "북마크됨" : "북마크 추가"}
      </button>
      {addBookmark.isError && <p role="alert">{addBookmark.error.message}</p>}
    </>
  );
}
```

- **`useQuery`**는 북마크 상태를 읽습니다. 내 북마크 화면은 목록 API를 조회하며 위와 같은 `listKey`를 사용합니다.
- **`useMutation`**은 사용자가 버튼을 누를 때 저장 요청을 보냅니다.
- **`invalidateQueries`**는 해당 키의 캐시를 오래된 것으로 표시합니다. 활성 조회는 기본적으로 다시 요청합니다.
- **`memberId`를 키에 넣는 이유**는 같은 브라우저에서 계정을 바꾸더라도 서로 다른 회원의 캐시를 구분하기 위해서입니다. API에서 누구의 북마크인지 판단하는 데는 서버 세션을 사용합니다. [TanStack Query의 변경 후 캐시 갱신 가이드](https://tanstack.com/query/latest/docs/framework/react/guides/invalidations-from-mutations)

## 5. 실무에서 적용할 기능 고르기

| 기능                      | 적용을 검토할 때                                                    | 사용하는 기능                       |
| ------------------------- | ------------------------------------------------------------------- | ----------------------------------- |
| FO 상품 목록·피드         | 사용자가 연속으로 다음 묶음을 불러오고, 앞서 읽은 결과를 같이 볼 때 | 페이지별 캐시, `useInfiniteQuery`   |
| FO 북마크·좋아요·장바구니 | 한 번의 변경을 상세, 목록, 상단 메뉴 등 여러 곳에 반영할 때         | `useMutation`, `invalidateQueries`  |
| FO 주문 상태·알림         | 같은 화면에 머무는 동안 상태가 바뀌어 정기적으로 확인할 때          | `refetchInterval`                   |
| BO 게시글 관리            | 상태 필터를 자주 오가고, 글을 숨긴 뒤 관련 목록을 갱신할 때         | 필터별 쿼리 키, `invalidateQueries` |

이 게시판에서는 **공개 목록·상세에는 현재 서버 조회를 쓰고, 브라우저 캐시가 필요한 기능부터 TanStack Query를 적용**하면 됩니다. FO에 북마크가 먼저 생기면 북마크부터, BO의 대화형 게시글 관리가 먼저 생기면 그 목록부터 시작할 수 있습니다. [TanStack Query 공식 가이드](https://tanstack.com/query/latest/docs/framework/react/overview)

## 짧은 실습

1. 게시판에서 같은 단어가 들어간 제목을 6개 이상 작성합니다.
2. 그 단어로 검색해서 2페이지로 이동하고, 주소를 새 탭에서 열어 같은 결과가 나오는지 확인합니다. 이 동작은 현재의 URL과 서버 조회로 제공됩니다.
3. 가정한 북마크 기능으로 돌아가, 42번 글을 북마크했을 때 갱신해야 할 키 두 개를 적어 봅니다.
4. 내가 아닌 다른 회원으로 로그인하면 어떤 키가 달라지는지 확인합니다.

**확인 답안** · 계정 ID가 `member-7`이면 `['bookmark-status', 'member-7', '42']`와 `['my-bookmarks', 'member-7']`입니다. 계정이 바뀌면 두 키의 회원 ID가 바뀝니다.

설명 구성 참고 · [HEROPY · Next.js 16 핵심 정리](https://www.heropy.dev/p/n7JHmI)

---

# 답변(원본)

**FO에서도 React Query(TanStack Query)를 쓸 일이 많아요.** 앞서 BO를 추천한 건 이 게시판에서 적용 효과가 먼저 드러날 화면으로 봤기 때문이에요. 적용 기준은 **FO냐 BO냐보다, 브라우저에서 서버 데이터를 얼마나 자주 다시 읽고 갱신하느냐**입니다.

| FO에서 만나는 기능         | React Query가 하는 일                                                                                    |
| -------------------------- | -------------------------------------------------------------------------------------------------------- |
| 상품 목록·무한 스크롤 피드 | 이미 읽은 페이지를 캐시하고, 다음 페이지를 이어서 불러옵니다.                                            |
| 좋아요·북마크·장바구니     | 변경 요청이 성공하면 관련 데이터만 다시 가져옵니다. 필요하면 응답 전에 화면을 먼저 갱신할 수도 있습니다. |
| 알림·주문 상태             | 일정 간격으로 다시 조회하거나, 사용자가 탭으로 돌아왔을 때 최신 상태를 가져옵니다.                       |

**지금 게시판의 공개 목록·상세는 현재 방식이 효율적이에요.** 검색어와 페이지가 URL에 있고, Next.js 서버가 그 조건에 맞는 화면을 렌더링합니다. 같은 목록을 브라우저 캐시에서도 관리하면 저장 후 목록과 전체 건수를 어느 쪽에서 갱신할지 추가로 정해야 해요. [TanStack Query의 서버 렌더링 가이드](https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr)

그래서 **BO에만 적용한다는 원칙은 두지 않는 게 좋겠습니다.** 이 프로젝트에서 FO에 북마크 같은 기능이 먼저 생기면, 그 기능에 React Query를 먼저 적용하면 돼요. 예를 들어 상세 화면에서 북마크를 누른 뒤 **상세의 버튼 상태와 내 북마크 목록**을 함께 갱신하는 흐름이면, 캐시와 `invalidateQueries`를 왜 쓰는지 바로 확인할 수 있습니다. [TanStack Query의 변경 후 캐시 갱신 가이드](https://tanstack.com/query/latest/docs/framework/react/guides/invalidations-from-mutations)
