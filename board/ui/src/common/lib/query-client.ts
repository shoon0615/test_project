import { environmentManager, QueryClient, type DefaultOptions } from '@tanstack/react-query'
import { HttpError, isAccessError } from './http-client'

/** 서버 요청마다 독립적인 캐시를 만들 수 있도록 QueryClient를 생성합니다. */
export function createQueryClient(defaultOptions: DefaultOptions = {}) {
  return new QueryClient({
    defaultOptions: {
      ...defaultOptions,
      queries: {
        staleTime: 30_000,
        retry: (failureCount, error) =>
          !environmentManager.isServer() &&
          !(error instanceof HttpError && error.status < 500) &&
          failureCount < 1,
        ...defaultOptions.queries
      },
      mutations: { retry: false, ...defaultOptions.mutations }
    }
  })
}

/** Suspense가 삼킨 캐시 오류도 전달합니다. 인증은 즉시, 그 외 오류는 갱신 완료 뒤 처리합니다. */
export function throwQueryError({ error, isFetching }: { error: unknown; isFetching: boolean }) {
  if (error && (isAccessError(error) || !isFetching)) throw error
}
