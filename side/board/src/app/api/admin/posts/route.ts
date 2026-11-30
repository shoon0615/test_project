import { parseConditions } from '@/features/admin-posts/query'
import { listAdminPosts } from '@/features/admin-posts/server/list-admin-posts'
import { isAdminPreviewEnabled } from '@/features/admin-posts/server/preview-access'

export async function GET(request: Request) {
  if (!isAdminPreviewEnabled()) return new Response(null, { status: 404 })
  return Response.json(await listAdminPosts(parseConditions(new URL(request.url).searchParams)))
}
