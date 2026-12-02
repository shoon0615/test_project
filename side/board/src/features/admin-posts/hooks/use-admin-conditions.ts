'use client'

import { useQueryStates } from 'nuqs'
import { useQueryClient } from '@tanstack/react-query'
import { adminPostsOptions } from '../queries'
import type { Conditions } from '../model'
import { adminSearchParams } from '../search-params'

/** 뒤로 가기와 새로고침으로 복원할 조회 상태를 URL 한곳에서 관리합니다. */
export function useAdminConditions() {
  const client = useQueryClient()
  const [conditions, setConditions] = useQueryStates(adminSearchParams, {
    history: 'push',
    shallow: true,
    scroll: false
  })
  /** 명시적인 검색·페이지 클릭은 URL이 같아도 최신 서버 결과를 요청합니다. */
  async function refreshConditions(next: Conditions) {
    // 먼저 요청을 시작해 URL 변경으로 마운트되는 조회와 진행 중 요청을 공유합니다.
    const request = client.fetchQuery({ ...adminPostsOptions(next), staleTime: 0 })
    void setConditions(next)
    // 조회 오류는 Query 상태와 목록 오류 UI에서 처리하고 폼 오류로 중복 표시하지 않습니다.
    await request.catch(() => {})
  }
  return { conditions, setConditions, refreshConditions }
}
