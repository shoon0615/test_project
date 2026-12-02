import { requestJson } from '@/common/lib/http-client'
import { paths } from '@/config/paths'
import { conditionsUrl } from '../search-params'
import { resultSchema, type Conditions, type Result } from '../model'

export async function fetchAdminPosts(
  conditions: Conditions,
  signal?: AbortSignal
): Promise<Result> {
  return requestJson(conditionsUrl(conditions, paths.api.adminPosts), resultSchema, {
    signal,
    cache: 'no-store'
  })
}
