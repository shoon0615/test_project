import Link from 'next/link'
import { paths } from '@/config/paths'
import { IntentLink } from '@/common/components/navigation/intent-link'
import { Search } from 'lucide-react'
import { PostPagination } from '@/features/posts/components/post-pagination'
import { PostWriter } from '@/features/posts/components/post-writer'
import { SignOutButton } from '@/features/auth/components/sign-out-button'
import { Button } from '@/common/components/ui/button'
import { Input } from '@/common/components/ui/input'
import { Label } from '@/common/components/ui/label'
import { formatPostDate } from '@/domain/posts/format-date'
import { currentMember } from '@/domain/auth/server/member-session'
import { listPostPage } from '@/domain/posts/server/repository'
import { firstSearchParam } from '@/common/lib/search-params'
import { PageShell, PageHeader } from '@/common/components/layout/page-shell'
import { Card, CardContent } from '@/common/components/ui/card'

type SearchParams = { q?: string | string[]; page?: string | string[] }

export async function PostBoard({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { q, page: pageParam } = await searchParams
  const query = firstSearchParam(q)?.trim() ?? ''
  const [{ posts, page, totalPosts, totalPages }, member] = await Promise.all([
    listPostPage(query, firstSearchParam(pageParam)),
    currentMember()
  ])

  return (
    <PageShell>
      <PageHeader
        title="게시판"
        eyebrow="BOARD COMMUNITY"
        description="새로운 소식과 다양한 이야기를 만나 보세요."
        actions={
          <>
            {member ? (
              <>
                <span className="text-sm text-muted-foreground">{member.displayName}님</span>
                <SignOutButton />
                <PostWriter />
              </>
            ) : (
              <>
                <Button asChild variant="outline">
                  <Link href={paths.auth.login}>로그인</Link>
                </Button>
                <Button asChild>
                  <Link href={paths.auth.signup}>회원가입</Link>
                </Button>
              </>
            )}
          </>
        }
      />
      <Card>
        <CardContent className="pt-6 sm:pt-8">
          <form
            action={paths.home}
            method="get"
            role="search"
            className="rounded-xl border border-border bg-accent/35 p-4 sm:p-5"
          >
            <Label htmlFor="post-search">제목 검색</Label>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Input
                key={query}
                id="post-search"
                name="q"
                type="search"
                defaultValue={query}
                className="w-auto flex-1 bg-background"
              />
              <Button type="submit">
                <Search aria-hidden="true" />
                검색
              </Button>
              {query && (
                <Button asChild variant="outline">
                  <Link href={paths.home}>초기화</Link>
                </Button>
              )}
            </div>
          </form>
          <p id="status" className="my-4 text-muted-foreground">
            {totalPosts > 0
              ? `${query ? '검색 결과' : '게시글'} ${totalPosts}개`
              : query
                ? '검색 결과가 없습니다.'
                : '게시글이 없습니다.'}
          </p>
          <ul
            aria-label="게시글 목록"
            className="overflow-hidden rounded-lg border border-border empty:hidden"
          >
            {posts.map((post) => (
              <li
                key={post.id}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border px-5 py-5 transition-colors last:border-b-0 hover:bg-accent/30"
              >
                <IntentLink
                  className="min-w-0 wrap-anywhere font-medium hover:underline"
                  href={paths.posts.detail(post.id)}
                >
                  {post.title}
                </IntentLink>
                <span className="flex flex-wrap gap-x-2 text-sm text-muted-foreground">
                  <span>{post.authorName ?? '작성자 미지정'}</span>
                  <time dateTime={post.createdAt}>{formatPostDate(post.createdAt)}</time>
                </span>
              </li>
            ))}
          </ul>
          <PostPagination query={query} page={page} totalPages={totalPages} />
        </CardContent>
      </Card>
    </PageShell>
  )
}
