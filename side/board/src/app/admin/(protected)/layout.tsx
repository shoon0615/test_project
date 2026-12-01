import type { ReactNode } from 'react'
import { redirect } from 'next/navigation'
import { getAdminAccess } from '@/features/admin-posts/server/admin-access'
import { AdminProvider } from '../provider'

/** 인증을 확인한 뒤에만 관리자 공급자와 스트리밍 경계를 렌더링합니다. */
export default async function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  if ((await getAdminAccess()) !== 'allowed') redirect('/admin/login')
  return <AdminProvider>{children}</AdminProvider>
}
