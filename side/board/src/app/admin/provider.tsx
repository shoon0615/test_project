'use client'

import type { ReactNode } from 'react'
import { NuqsAdapter } from 'nuqs/adapters/next/app'
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter'
import { ThemeProvider } from '@mui/material/styles'
import { QueryProvider } from '@/common/components/providers/query-provider'
import { adminQueryDefaults } from '@/features/auth/components/admin-access-boundary'
import { adminTheme } from './theme'

/** 관리자 화면에서 사용하는 클라이언트 공급자를 한곳에 구성합니다. */
export function AdminAppearanceProvider({ children }: { children: ReactNode }) {
  return (
    <AppRouterCacheProvider>
      <ThemeProvider theme={adminTheme}>{children}</ThemeProvider>
    </AppRouterCacheProvider>
  )
}

export function AdminProvider({ children }: { children: ReactNode }) {
  return (
    <AdminAppearanceProvider>
      <NuqsAdapter>
        <QueryProvider defaultOptions={adminQueryDefaults}>{children}</QueryProvider>
      </NuqsAdapter>
    </AdminAppearanceProvider>
  )
}
