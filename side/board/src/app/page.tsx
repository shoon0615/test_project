import Link from 'next/link'
import { PostWriter } from '@/components/PostWriter'
import { formatPostDate } from '@/server/post-date'
import { listPosts } from '@/server/posts'

export const dynamic = 'force-dynamic'

export default async function BoardPage() {
  const posts = await listPosts()

  return (
    <main>
      <header className="flex items-center justify-between gap-3">
        <h1>게시판</h1>
        <PostWriter />
      </header>
      <p id="status" className="my-4 text-muted-foreground">{posts.length ? `게시글 ${posts.length}개` : '게시글이 없습니다.'}</p>
      <ul aria-label="게시글 목록">
        {posts.map((post) => (
          <li key={post.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-3">
            <Link className="min-w-0 px-1 wrap-anywhere hover:underline" href={`/posts/${post.id}`} prefetch={false}>{post.title}</Link>
            <time className="text-muted-foreground" dateTime={post.createdAt}>{formatPostDate(post.createdAt)}</time>
          </li>
        ))}
      </ul>
    </main>
  )
}
