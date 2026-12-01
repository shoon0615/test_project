'use client'

import { useState, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import { QueryClientProvider } from '@tanstack/react-query'
import { createQueryClient } from '@/common/lib/query-client'

const QueryDevtools =
  process.env.NODE_ENV === 'development'
    ? dynamic(
        () => import('@tanstack/react-query-devtools').then((module) => module.ReactQueryDevtools),
        { ssr: false }
      )
    : null

/** Suspense 바깥에서 캐시를 유지하고 보호 레이아웃이 해제되면 함께 폐기합니다. */
export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(createQueryClient)
  return (
    <QueryClientProvider client={client}>
      {children}
      {QueryDevtools && <QueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  )
}
