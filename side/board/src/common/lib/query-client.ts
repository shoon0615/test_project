import { environmentManager, QueryClient } from '@tanstack/react-query'
import { HttpError } from './http-client'

/** 서버 요청마다 독립적인 캐시를 만들 수 있도록 QueryClient를 생성합니다. */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (failureCount, error) =>
          !environmentManager.isServer() &&
          !(error instanceof HttpError && error.status < 500) &&
          failureCount < 1
      },
      mutations: { retry: false }
    }
  })
}
