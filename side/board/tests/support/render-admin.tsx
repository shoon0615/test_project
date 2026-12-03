import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider } from '@mui/material/styles'
import { NuqsTestingAdapter } from 'nuqs/adapters/testing'
import { adminTheme } from '@/app/admin/theme'
import { createQueryClient } from '@/common/lib/query-client'
import {
  AdminAccessBoundary,
  adminQueryDefaults
} from '@/features/auth/components/admin-access-boundary'
import { AdminList } from '@/features/admin-posts/components/admin-list'
import { queryClients } from './query-clients'

/** 실제 API 함수·Query·URL 상태·화면을 연결하고 테스트별 캐시는 격리합니다. */
export function renderAdmin({ searchParams = '', automaticRetry = false } = {}) {
  const client = createQueryClient(adminQueryDefaults)
  client.setDefaultOptions({
    ...client.getDefaultOptions(),
    queries: {
      ...client.getDefaultOptions().queries,
      ...(automaticRetry ? { retryDelay: 0 } : { retry: false }),
      gcTime: Infinity
    }
  })
  queryClients.add(client)
  return {
    client,
    user: userEvent.setup(),
    ...render(
      <ThemeProvider theme={adminTheme}>
        <NuqsTestingAdapter searchParams={searchParams} hasMemory>
          <QueryClientProvider client={client}>
            <AdminAccessBoundary>
              <AdminList />
            </AdminAccessBoundary>
          </QueryClientProvider>
        </NuqsTestingAdapter>
      </ThemeProvider>
    )
  }
}
