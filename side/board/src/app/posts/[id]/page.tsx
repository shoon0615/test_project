import Link from 'next/link'
import { paths } from '@/config/paths'
import { notFound } from 'next/navigation'
import { PostActions } from '@/features/posts/components/post-actions'
import { Button } from '@/common/components/ui/button'
import { currentMember } from '@/domain/auth/server/member-session'
import { ownsPost } from '@/domain/posts/policy'
import { formatPostDate } from '@/domain/posts/format-date'
import { findPost } from '@/domain/posts/server/repository'
import { PageShell } from '@/common/components/layout/page-shell'
import { Card, CardHeader, CardContent, CardFooter } from '@/common/components/ui/card'
import { ArrowLeft, UserRound, CalendarDays } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [post, member] = await Promise.all([findPost(id), currentMember()])
  if (!post) notFound()

  return (
    <PageShell className="max-w-3xl">
      <Button asChild variant="ghost" className="mb-5 -ml-3">
        <Link href={paths.home} prefetch={false}>
          <ArrowLeft aria-hidden="true" />
          게시판으로
        </Link>
      </Button>
      <Card>
        <article>
          <CardHeader className="border-b border-border">
            <p className="text-xs font-bold tracking-widest text-primary">COMMUNITY / POST</p>
            <h1>{post.title}</h1>
            <section
              aria-label="작성 정보"
              className="mt-3 flex flex-wrap gap-4 text-sm text-muted-foreground"
            >
              <span className="inline-flex items-center gap-2">
                <UserRound aria-hidden="true" className="size-4" />
                {post.authorName ?? '작성자 미지정'}
              </span>
              <span className="inline-flex items-center gap-2">
                <CalendarDays aria-hidden="true" className="size-4" />
                <time dateTime={post.createdAt}>{formatPostDate(post.createdAt)}</time>
              </span>
            </section>
          </CardHeader>
          <CardContent className="pt-8">
            <section aria-label="게시글 내용">
              <p
                id="post-content"
                className="min-h-48 wrap-anywhere whitespace-pre-wrap text-base leading-8"
              >
                {post.content}
              </p>
            </section>
          </CardContent>
          <CardFooter className="justify-end">
            {ownsPost(post, member?.id) ? (
              <PostActions key={post.id} post={post} />
            ) : (
              <Button asChild variant="outline">
                <Link href={paths.home} prefetch={false}>
                  목록
                </Link>
              </Button>
            )}
          </CardFooter>
        </article>
      </Card>
    </PageShell>
  )
}
