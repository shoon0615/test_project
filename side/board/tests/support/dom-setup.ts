import { afterEach, beforeEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'
import { queryClients } from './query-clients'

beforeEach(() => {
  // listen 이후의 fetch를 감싸야 MSW interceptor를 우회하지 않습니다.
  const interceptedFetch = globalThis.fetch.bind(globalThis)
  // Node fetch는 상대 URL을 받지 않습니다. HTTP 요청 자체는 native fetch/MSW로 처리합니다.
  vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) =>
    interceptedFetch(typeof input === 'string' ? new URL(input, window.location.href) : input, init)
  )
})
afterEach(() => {
  cleanup()
  for (const client of queryClients) client.clear()
  queryClients.clear()
  vi.unstubAllGlobals()
})
