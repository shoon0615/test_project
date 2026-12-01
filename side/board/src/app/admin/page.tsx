import { redirect } from 'next/navigation'
import { listAdminPosts } from '@/features/admin-posts/server/list-admin-posts'
import { AdminList } from '@/features/admin-posts/components/admin-list'
import { parseConditions } from '@/features/admin-posts/query'
import { getAdminAccess } from '@/features/admin-posts/server/admin-access'

export const dynamic = 'force-dynamic'

export default async function AdminPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (await getAdminAccess() !== 'allowed') redirect('/admin/login')
  const input = await searchParams
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(input)) {
    const first = Array.isArray(value) ? value[0] : value
    if (first !== undefined) params.set(key, first)
  }
  const conditions = parseConditions(params)
  return <AdminList conditions={conditions} initialResult={await listAdminPosts(conditions)} />
}
