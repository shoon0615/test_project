import { request } from '@/common/lib/http-client'
import { conditionsUrl } from './search-params'
import type { Conditions, Result } from './model'

export async function fetchAdminPosts(
  conditions: Conditions,
  signal?: AbortSignal
): Promise<Result> {
  const response = await request(conditionsUrl(conditions, '/api/admin/posts'), {
    signal,
    cache: 'no-store'
  })
  return response.json()
}
