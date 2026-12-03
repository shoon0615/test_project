import { postPageSize } from '@/domain/posts/model'
import 'server-only'
import type { Conditions, Result } from '../model'
import { formatPostDate } from '@/domain/posts/format-date'
import { listStoredPosts } from '@/domain/posts/server/repository'
import { getDatabase, postgresEnabled } from '@/domain/database'
import { createPostRepository } from '@/domain/posts/server/postgres-repository'

export async function listAdminPosts(conditions: Conditions): Promise<Result> {
  if (postgresEnabled()) {
    const result = await createPostRepository(getDatabase()).page(conditions, true)
    return {
      total: result.total,
      page: result.page,
      totalPages: result.totalPages,
      rows: result.rows.map((post) => ({
        id: post.id,
        title: post.title,
        author: post.authorName?.trim() || '작성자 미지정',
        createdAt: post.createdAt,
        dateLabel: formatPostDate(post.createdAt),
        visibility: post.visibility
      }))
    }
  }
  const posts = (await listStoredPosts())
    .map((post) => {
      const author = post.authorName?.trim() ?? ''
      return { ...post, author }
    })
    .filter(
      (post) =>
        post.title.toLowerCase().includes(conditions.q.toLowerCase()) &&
        (conditions.visibility === 'all' || post.visibility === conditions.visibility) &&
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
  const totalPages = Math.ceil(posts.length / postPageSize)
  const page = Math.max(1, Math.min(conditions.page, totalPages))
  const rows = posts.slice((page - 1) * postPageSize, page * postPageSize).map((post) => ({
    id: post.id,
    title: post.title,
    author: post.author || '작성자 미지정',
    createdAt: post.createdAt,
    dateLabel: formatPostDate(post.createdAt),
    visibility: post.visibility
  }))
  return { rows, total: posts.length, page, totalPages }
}
