'use client'

import { useQuery } from '@tanstack/react-query'
import { conditionsUrl, type Conditions, type Result } from '../query'

/** 검색 조건마다 캐시를 구분하고 서버가 제공한 첫 결과를 사용합니다. */
export function useAdminPosts(conditions: Conditions, initialResult: Result) {
  return useQuery({
    queryKey: ['admin-posts', conditions],
    queryFn: async ({ signal }) => {
      const response = await fetch(conditionsUrl(conditions, '/api/admin/posts'), { signal })
      if (!response.ok) throw new Error('목록을 불러오지 못했습니다.')
      return response.json() as Promise<Result>
    },
    initialData: initialResult,
  })
}
