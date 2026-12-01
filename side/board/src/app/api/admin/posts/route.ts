import { loadConditions } from '@/features/admin-posts/search-params'
import { listAdminPosts } from '@/features/admin-posts/server/list-admin-posts'
import { getAdminAccess } from '@/features/admin-posts/server/admin-access'

export async function GET(request: Request) {
  const access = await getAdminAccess()
  if (access !== 'allowed')
    return Response.json(
      { error: '접근 권한이 없습니다.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    )
  return Response.json(await listAdminPosts(loadConditions(new URL(request.url).searchParams)), {
    headers: { 'Cache-Control': 'private, no-store' }
  })
}
