import 'server-only'
import { cache } from 'react'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { cookies } from 'next/headers'

const cookieName = 'board_admin_session'
const sessionSeconds = 8 * 60 * 60
const sessionDir = () =>
  process.env.BOARD_ADMIN_AUTH_DIR ?? join(process.cwd(), '.board-auth', 'admin-sessions')

function sessionPath(token: string | undefined) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null
  return join(sessionDir(), createHash('sha256').update(token).digest('hex') + '.json')
}

/** FO 회원과 무관한 관리자 세션을 확인합니다. */
async function readAdminAccess(): Promise<'anonymous' | 'allowed'> {
  const path = sessionPath((await cookies()).get(cookieName)?.value)
  if (!path) return 'anonymous'
  try {
    const session = JSON.parse(await readFile(path, 'utf8')) as { expiresAt: number }
    if (session.expiresAt > Date.now()) return 'allowed'
    await rm(path, { force: true })
    return 'anonymous'
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return 'anonymous'
    throw error
  }
}

export const getAdminAccess = cache(readAdminAccess)

/** 개발 환경에서는 별도 설정 없이 테스트 계정을 사용합니다. */
export function verifyAdminCredentials(username: string, password: string) {
  const expectedUser =
    process.env.BOARD_ADMIN_USER ?? (process.env.NODE_ENV === 'development' ? 'admin' : '')
  const expectedPassword =
    process.env.BOARD_ADMIN_PASSWORD ?? (process.env.NODE_ENV === 'development' ? 'admin1234' : '')
  if (!expectedUser || !expectedPassword || username.length > 128 || password.length > 128)
    return false
  const digest = (value: string) => createHash('sha256').update(value).digest()
  return (
    timingSafeEqual(digest(username), digest(expectedUser)) &&
    timingSafeEqual(digest(password), digest(expectedPassword))
  )
}

export async function startAdminSession(secure: boolean) {
  const token = randomBytes(32).toString('hex')
  const path = sessionPath(token)
  if (!path) throw new Error('관리자 세션을 생성하지 못했습니다.')
  await mkdir(sessionDir(), { recursive: true, mode: 0o700 })
  await writeFile(path, JSON.stringify({ expiresAt: Date.now() + sessionSeconds * 1000 }), {
    flag: 'wx',
    mode: 0o600
  })
  const store = await cookies()
  const previous = sessionPath(store.get(cookieName)?.value)
  if (previous) await rm(previous, { force: true })
  store.set(cookieName, token, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: sessionSeconds
  })
}

export async function endAdminSession() {
  const store = await cookies()
  const path = sessionPath(store.get(cookieName)?.value)
  if (path) await rm(path, { force: true })
  store.delete(cookieName)
}
