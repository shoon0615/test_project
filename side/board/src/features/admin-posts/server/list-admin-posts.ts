import 'server-only'
import type { Conditions, Result } from '../model'
import { formatPostDate } from '@/features/posts/format-date'
import { listPosts } from '@/features/posts/server/repository'

export async function listAdminPosts(conditions: Conditions): Promise<Result> {
  const posts = (await listPosts())
    .map((post) => {
      const author =
        'authorName' in post && typeof post.authorName === 'string' ? post.authorName.trim() : ''
      return { ...post, author }
    })
    .filter(
      (post) =>
        post.title.toLowerCase().includes(conditions.q.toLowerCase()) &&
        (conditions.author === 'all' ||
          (conditions.author === 'assigned' ? !!post.author : !post.author))
    )
  const direction = conditions.order === 'asc' ? 1 : -1
  posts.sort(
    (left, right) =>
      direction *
      (left[conditions.sort].localeCompare(right[conditions.sort], 'ko') ||
        left.id.localeCompare(right.id))
  )
  const totalPages = Math.ceil(posts.length / 5)
  const page = Math.max(1, Math.min(conditions.page, totalPages))
  const rows = posts.slice((page - 1) * 5, page * 5).map((post) => ({
    id: post.id,
    title: post.title,
    author: post.author || '작성자 미지정',
    createdAt: post.createdAt,
    dateLabel: formatPostDate(post.createdAt)
  }))
  return { rows, total: posts.length, page, totalPages }
}
