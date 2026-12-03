import { redirect } from 'next/navigation'
import { paths } from '@/config/paths'
import { getAdminAccess } from '@/domain/auth/server/admin-session'
import { AdminAppearanceProvider } from '../provider'
import { AdminLoginView } from '../_components/admin-login-view'

export const dynamic = 'force-dynamic'

export default async function AdminLoginPage({
  searchParams
}: {
  searchParams: Promise<{ error?: string }>
}) {
  if ((await getAdminAccess()) === 'allowed') redirect(paths.admin.root)
  const { error } = await searchParams
  return (
    <AdminAppearanceProvider>
      <AdminLoginView failed={Boolean(error)} />
    </AdminAppearanceProvider>
  )
}
