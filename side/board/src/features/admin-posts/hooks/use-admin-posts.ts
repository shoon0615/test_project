'use client'

import { useQuery } from '@tanstack/react-query'
import { adminPostsOptions } from '../queries'
import type { Conditions } from '../model'

/** 서버가 hydrate한 캐시를 사용하고 조건 변경 시 해당 조건만 조회합니다. */
export function useAdminPosts(conditions: Conditions) {
  return useQuery(adminPostsOptions(conditions))
}
