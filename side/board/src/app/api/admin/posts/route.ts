import { parseConditions } from '@/app/admin/query'
import { listAdminPosts } from '@/server/admin-posts'

export async function GET(request: Request) {
  if (process.env.NODE_ENV !== 'development' && process.env.BOARD_BO_PREVIEW !== '1') return new Response(null, { status: 404 })
  return Response.json(await listAdminPosts(parseConditions(new URL(request.url).searchParams)))
}
