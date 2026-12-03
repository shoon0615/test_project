import { credentialsSchema, signupSchema } from '@/domain/auth/model'
import {
  authenticateMember,
  endSession,
  registerMember,
  startSession
} from '@/domain/auth/server/member-session'
import { noStoreJson as postJson } from '@/common/server/json-response'
import { readJsonInput } from '@/common/server/read-json-input'
import { acceptsWriteOrigin, isSecureRequest } from '@/common/server/request-origin'
import { checkAuthLimit } from '@/domain/auth/server/request-limit'

export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  if (!acceptsWriteOrigin(request)) return postJson({ error: '요청 출처를 확인해 주세요.' }, 403)

  const { action } = await params
  if (action === 'logout') {
    await endSession()
    return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
  }
  if (action !== 'signup' && action !== 'login')
    return postJson({ error: '요청을 찾을 수 없습니다.' }, 404)

  const input = await readJsonInput(request, 4 * 1024)
  if (!input.ok) return postJson({ error: input.error }, input.status)

  const isSignup = action === 'signup'
  let member
  if (isSignup) {
    const signup = signupSchema.safeParse(input.data)
    if (!signup.success)
      return postJson({ error: '아이디, 비밀번호, 표시 이름 형식을 확인해 주세요.' }, 400)
    const limited = await checkAuthLimit(request, 'signup', signup.data.username)
    if (limited) return limited
    member = await registerMember(signup.data)
  } else {
    const credentials = credentialsSchema.safeParse(input.data)
    if (!credentials.success)
      return postJson({ error: '아이디와 비밀번호 형식을 확인해 주세요.' }, 400)
    const limited = await checkAuthLimit(request, 'login', credentials.data.username)
    if (limited) return limited
    member = await authenticateMember(credentials.data)
  }
  if (!member) {
    return isSignup
      ? postJson({ error: '이미 사용 중인 아이디입니다.' }, 409)
      : postJson({ error: '아이디 또는 비밀번호가 올바르지 않습니다.' }, 401)
  }

  await startSession(member, isSecureRequest(request))
  return postJson(member, isSignup ? 201 : 200)
}
