import { queryOptions } from '@tanstack/react-query'
import { fetchAdminPosts } from './api/get-posts'
import type { Conditions } from './model'

export const adminPostKeys = {
  all: ['admin-posts'] as const,
  list: (conditions: Conditions) => ['admin-posts', 'list', conditions] as const
}

/** 서버 hydration과 브라우저 조회·prefetch가 같은 키를 사용합니다. */
export function adminPostsOptions(conditions: Conditions) {
  return queryOptions({
    queryKey: adminPostKeys.list(conditions),
    queryFn: ({ signal }) => fetchAdminPosts(conditions, signal)
  })
}
