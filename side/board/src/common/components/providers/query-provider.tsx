'use client'

import { useState, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import { QueryClientProvider, type DefaultOptions } from '@tanstack/react-query'
import { createQueryClient } from '@/common/lib/query-client'

const QueryDevtools =
  process.env.NODE_ENV === 'development'
    ? dynamic(
        () => import('@tanstack/react-query-devtools').then((module) => module.ReactQueryDevtools),
        { ssr: false }
      )
    : null

/** Suspense 바깥에서 캐시를 유지하며 기본 정책은 Provider 마운트 시 한 번 구성합니다. */
export function QueryProvider({
  children,
  defaultOptions
}: {
  children: ReactNode
  defaultOptions?: DefaultOptions
}) {
  const [client] = useState(() => createQueryClient(defaultOptions))
  return (
    <QueryClientProvider client={client}>
      {children}
      {QueryDevtools && <QueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  )
}
