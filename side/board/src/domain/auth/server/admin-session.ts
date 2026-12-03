import 'server-only'
import { cache } from 'react'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { cookies } from 'next/headers'
import { getServerConfig } from '@/config/server'
import { getDatabase, postgresEnabled } from '@/domain/database'
import { createAuthRepository } from './postgres-auth'

const cookieName = 'board_admin_session'
const sessionSeconds = 8 * 60 * 60
const sessionDir = () => getServerConfig().adminSessionDirectory

function sessionPath(token: string | undefined) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null
  return join(sessionDir(), createHash('sha256').update(token).digest('hex') + '.json')
}

/** FO 회원과 무관한 관리자 세션을 확인합니다. */
async function readAdminSession(): Promise<{ username?: string } | null> {
  const token = (await cookies()).get(cookieName)?.value
  const path = sessionPath(token)
  if (!path) return null
  if (postgresEnabled())
    return createAuthRepository(getDatabase()).adminSession(
      createHash('sha256').update(token!).digest('hex')
    )
  try {
    const session = JSON.parse(await readFile(path, 'utf8')) as {
      expiresAt: number
      username?: string
    }
    if (session.expiresAt > Date.now()) return session
    await rm(path, { force: true })
    return null
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return null
    throw error
  }
}

const currentAdminSession = cache(readAdminSession)
export const getAdminAccess = cache(async () =>
  (await currentAdminSession()) ? ('allowed' as const) : ('anonymous' as const)
)

/** 이름 없는 구버전 세션은 운영 변경 전에 재로그인을 요구합니다. */
export async function getAdminIdentity() {
  const session = await currentAdminSession()
  return typeof session?.username === 'string' && session.username ? session.username : null
}

/** 개발 환경에서는 별도 설정 없이 테스트 계정을 사용합니다. */
export function verifyAdminCredentials(username: string, password: string) {
  const { adminUsername: expectedUser, adminPassword: expectedPassword } = getServerConfig()
  if (!expectedUser || !expectedPassword || username.length > 128 || password.length > 128)
    return false
  const digest = (value: string) => createHash('sha256').update(value).digest()
  return (
    timingSafeEqual(digest(username), digest(expectedUser)) &&
    timingSafeEqual(digest(password), digest(expectedPassword))
  )
}

export async function startAdminSession(secure: boolean, username: string) {
  const token = randomBytes(32).toString('hex')
  const path = sessionPath(token)
  if (!path) throw new Error('관리자 세션을 생성하지 못했습니다.')
  if (!postgresEnabled()) {
    await mkdir(sessionDir(), { recursive: true, mode: 0o700 })
    await writeFile(
      path,
      JSON.stringify({ expiresAt: Date.now() + sessionSeconds * 1000, username }),
      {
        flag: 'wx',
        mode: 0o600
      }
    )
  }
  const store = await cookies()
  const previous = sessionPath(store.get(cookieName)?.value)
  if (postgresEnabled()) {
    const oldToken = store.get(cookieName)?.value
    await createAuthRepository(getDatabase()).startAdminSession(
      createHash('sha256').update(token).digest('hex'),
      username,
      new Date(Date.now() + sessionSeconds * 1000),
      previous && oldToken ? createHash('sha256').update(oldToken).digest('hex') : undefined
    )
  } else if (previous) await rm(previous, { force: true })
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
  if (path) {
    if (postgresEnabled())
      await createAuthRepository(getDatabase()).deleteAdminSession(
        createHash('sha256').update(store.get(cookieName)!.value).digest('hex')
      )
    else await rm(path, { force: true })
  }
  store.delete(cookieName)
}
