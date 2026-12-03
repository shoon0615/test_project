import { acceptsWriteOrigin, isSecureRequest } from '@/common/server/request-origin'
import { paths } from '@/config/paths'
import { checkAuthLimit } from '@/domain/auth/server/request-limit'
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
  if (typeof username !== 'string' || typeof password !== 'string') {
    return redirectTo(paths.admin.login(true))
  }
  const limited = await checkAuthLimit(request, 'admin', username)
  if (limited) return limited
  if (!verifyAdminCredentials(username, password)) return redirectTo(paths.admin.login(true))
  await startAdminSession(isSecureRequest(request), username)
  return redirectTo(paths.admin.root)
}
