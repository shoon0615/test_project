'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import type { ModerationInput } from '@/domain/posts/model'
import { submitModeration } from '../api/moderate-post'
import { adminPostKeys } from '../queries'

/** 운영 변경은 자동 재시도하지 않고 완료 후 모든 조건의 목록 캐시를 갱신합니다. */
export function useModeratePost(id: string) {
  const client = useQueryClient()
  const router = useRouter()
  return useMutation({
    mutationFn: (input: ModerationInput) => submitModeration(id, input),
    retry: false,
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: adminPostKeys.all })
      router.refresh()
    }
  })
}
