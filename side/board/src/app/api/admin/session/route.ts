import { acceptsWriteOrigin } from '@/common/server/request-origin'
import { paths } from '@/config/paths'
import {
  endAdminSession,
  startAdminSession,
  verifyAdminCredentials
} from '@/domain/auth/server/admin-session'

function redirectTo(path: string) {
  return new Response(null, {
    status: 303,
    headers: { Location: path, 'Cache-Control': 'no-store' }
  })
}

export async function POST(request: Request) {
  if (!acceptsWriteOrigin(request)) return new Response(null, { status: 403 })
  const form = await request.formData()
  if (form.get('action') === 'logout') {
    await endAdminSession()
    return redirectTo(paths.admin.login())
  }
  const username = form.get('username')
  const password = form.get('password')
  if (
    typeof username !== 'string' ||
    typeof password !== 'string' ||
    !verifyAdminCredentials(username, password)
  ) {
    return redirectTo(paths.admin.login(true))
  }
  const protocol = request.headers.get('x-forwarded-proto') ?? new URL(request.url).protocol
  await startAdminSession(protocol === 'https' || protocol === 'https:', username)
  return redirectTo(paths.admin.root)
}
