import { notFound } from 'next/navigation'
import { listAdminPosts } from '@/server/admin-posts'
import { AdminList } from './admin-list'
import { parseConditions } from './query'

export const dynamic = 'force-dynamic'

export default async function AdminPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (process.env.NODE_ENV !== 'development' && process.env.BOARD_BO_PREVIEW !== '1') notFound()
  const input = await searchParams
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(input)) {
    const first = Array.isArray(value) ? value[0] : value
    if (first !== undefined) params.set(key, first)
  }
  const conditions = parseConditions(params)
  return <AdminList conditions={conditions} initialResult={await listAdminPosts(conditions)} />
}
