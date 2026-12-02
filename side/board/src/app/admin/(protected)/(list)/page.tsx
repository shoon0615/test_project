import { redirect } from 'next/navigation'
import { paths } from '@/config/paths'
import { Suspense } from 'react'
import { AdminPostsResults } from '@/features/admin-posts/server/admin-posts-results'
import { loadConditions } from '@/features/admin-posts/search-params'
import { getAdminAccess } from '@/domain/auth/server/admin-session'
import { LoadingState } from '@/common/components/feedback/loading-state'

export const dynamic = 'force-dynamic'

export default async function AdminPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  if ((await getAdminAccess()) !== 'allowed') redirect(paths.admin.login())
  const conditions = await loadConditions(searchParams)
  return (
    <Suspense
      key={JSON.stringify(conditions)}
      fallback={<LoadingState label="관리자 게시글을 불러오는 중입니다." />}
    >
      <AdminPostsResults conditions={conditions} />
    </Suspense>
  )
}
