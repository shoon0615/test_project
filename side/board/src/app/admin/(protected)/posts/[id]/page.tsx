import Link from 'next/link'
import { paths } from '@/config/paths'
import { notFound, redirect } from 'next/navigation'
import { formatPostDate } from '@/domain/posts/format-date'
import { findPost } from '@/domain/posts/server/repository'
import { getAdminAccess } from '@/domain/auth/server/admin-session'

export const dynamic = 'force-dynamic'

export default async function AdminPostPage({ params }: { params: Promise<{ id: string }> }) {
  if ((await getAdminAccess()) !== 'allowed') redirect(paths.admin.login())

  const { id } = await params
  const post = await findPost(id)
  if (!post) notFound()

  const author =
    'authorName' in post && typeof post.authorName === 'string' && post.authorName.trim()
      ? post.authorName
      : '작성자 미지정'

  return (
    <main>
      <article>
        <h1>{post.title}</h1>
        <p className="muted">
          {author} · <time dateTime={post.createdAt}>{formatPostDate(post.createdAt)}</time>
        </p>
        <p id="post-content">{post.content}</p>
        <Link href={paths.admin.root}>관리자 목록</Link>
      </article>
    </main>
  )
}
