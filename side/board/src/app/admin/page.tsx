import { notFound } from 'next/navigation'
import { formatPostDate } from '@/server/post-date'
import { listPosts } from '@/server/posts'
import { AdminList } from './admin-list'

export const dynamic = 'force-dynamic'

const pageSize = 5
type SearchParams = Promise<Record<string, string | string[] | undefined>>

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export default async function AdminPage({ searchParams }: { searchParams: SearchParams }) {
  if (process.env.NODE_ENV !== 'development' && process.env.BOARD_BO_PREVIEW !== '1') notFound()

  const params = await searchParams
  const query = first(params.q)?.trim() ?? ''
  const search = query.toLowerCase()
  const pageParam = first(params.page) ?? ''
  const requestedPage = /^\d+$/.test(pageParam) ? Number(pageParam) : 1
  const posts = (await listPosts())
    .filter((post) => post.title.toLowerCase().includes(search))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const totalPages = Math.ceil(posts.length / pageSize)
  const page = Math.max(1, Math.min(requestedPage, totalPages))
  const start = (page - 1) * pageSize

  const rows = posts.slice(start, start + pageSize).map((post) => ({
    id: post.id,
    title: post.title,
    author: 'authorName' in post && typeof post.authorName === 'string' && post.authorName.trim()
      ? post.authorName : '작성자 미지정',
    createdAt: post.createdAt,
    dateLabel: formatPostDate(post.createdAt),
  }))

  return <AdminList rows={rows} query={query} page={page} totalPages={totalPages} total={posts.length} />
}
