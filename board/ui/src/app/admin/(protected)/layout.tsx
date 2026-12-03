import type { ReactNode } from 'react'
import { paths } from '@/config/paths'
import { redirect } from 'next/navigation'
import { getAdminAccess } from '@/domain/auth/server/admin-session'
import { AdminAccessBoundary } from '@/features/auth/components/admin-access-boundary'
import { AdminProvider } from '../provider'
import { AdminShell } from '../_components/admin-shell'

/** 인증을 확인한 뒤에만 관리자 공급자와 스트리밍 경계를 렌더링합니다. */
export default async function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  if ((await getAdminAccess()) !== 'allowed') redirect(paths.admin.login())
  return (
    <AdminProvider>
      <AdminShell>
        <AdminAccessBoundary>{children}</AdminAccessBoundary>
      </AdminShell>
    </AdminProvider>
  )
}
