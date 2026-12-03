import 'server-only'
import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { createQueryClient } from '@/common/lib/query-client'
import { AdminList } from '../components/admin-list'
import { adminPostsOptions } from '../queries'
import type { Conditions } from '../model'
import { listAdminPosts } from './list-admin-posts'

/** 서버에서 미리 읽은 결과와 조회 시각을 클라이언트 캐시에 전달합니다. */
export async function AdminPostsResults({ conditions }: { conditions: Conditions }) {
  const client = createQueryClient()
  await client.fetchQuery({
    ...adminPostsOptions(conditions),
    queryFn: () => listAdminPosts(conditions)
  })
  return (
    <HydrationBoundary state={dehydrate(client)}>
      <AdminList />
    </HydrationBoundary>
  )
}
