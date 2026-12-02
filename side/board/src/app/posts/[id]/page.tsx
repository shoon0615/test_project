import Link from 'next/link'
import { paths } from '@/config/paths'
import { notFound } from 'next/navigation'
import { PostActions } from '@/features/posts/components/post-actions'
import { Button } from '@/common/components/ui/button'
import { currentMember } from '@/domain/auth/server/member-session'
import { ownsPost } from '@/domain/posts/policy'
import { formatPostDate } from '@/domain/posts/format-date'
import { findPost } from '@/domain/posts/server/repository'

export const dynamic = 'force-dynamic'

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [post, member] = await Promise.all([findPost(id), currentMember()])
  if (!post) notFound()

  return (
    <main>
      <article>
        <h1>{post.title}</h1>
        <p className="my-4 flex flex-wrap gap-x-3 text-muted-foreground">
          <span>{post.authorName ?? '작성자 미지정'}</span>
          <time dateTime={post.createdAt}>{formatPostDate(post.createdAt)}</time>
        </p>
        <p id="post-content" className="my-4 wrap-anywhere whitespace-pre-wrap">
          {post.content}
        </p>
        {ownsPost(post, member?.id) ? (
          <PostActions key={post.id} post={post} />
        ) : (
          <Button asChild variant="outline">
            <Link href={paths.home} prefetch={false}>
              목록
            </Link>
          </Button>
        )}
      </article>
    </main>
  )
}
