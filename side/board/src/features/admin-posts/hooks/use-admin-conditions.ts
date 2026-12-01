'use client'

import { useQueryStates } from 'nuqs'
import { adminSearchParams } from '../search-params'

/** 뒤로 가기와 새로고침으로 복원할 조회 상태를 URL 한곳에서 관리합니다. */
export function useAdminConditions() {
  const [conditions, setConditions] = useQueryStates(adminSearchParams, {
    history: 'push',
    shallow: true,
    scroll: false
  })
  return { conditions, setConditions }
}
