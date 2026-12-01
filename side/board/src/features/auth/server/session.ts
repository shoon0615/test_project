import 'server-only'
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { link, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { cookies } from 'next/headers'
import type { Credentials, SignupInput } from '@/features/auth/model'

export type Member = { id: string; displayName: string }
type Account = Member & { salt: string; passwordHash: string }
type Session = { member: Member; expiresAt: number }

const cookieName = 'board_session'
const sessionSeconds = 60 * 60 * 24 * 7

function storagePath(kind: 'accounts' | 'sessions', key: string) {
  return join(process.env.BOARD_AUTH_DIR ?? join(process.cwd(), '.board-auth'), kind, key + '.json')
}

function fileError(error: unknown, code: string) {
  return error instanceof Error && 'code' in error && error.code === code
}

async function readRecord<T>(path: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    if (fileError(error, 'ENOENT')) return null
    throw error
  }
}

async function insertRecord(path: string, data: unknown) {
  await mkdir(dirname(path), { recursive: true, mode: 0o700 })
  const temporary = path + '.' + randomUUID() + '.tmp'
  try {
    await writeFile(temporary, JSON.stringify(data), { flag: 'wx', mode: 0o600 })
    // 완성된 파일만 공개하고, 동시에 가입해도 같은 아이디는 한 번만 생성한다.
    await link(temporary, path)
    return true
  } catch (error) {
    if (fileError(error, 'EEXIST')) return false
    throw error
  } finally {
    await rm(temporary, { force: true })
  }
}

function hashPassword(password: string, salt: string): Promise<Buffer> {
  const options = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, options, (error, key) => {
      if (error) reject(error)
      else resolve(key)
    })
  })
}

export async function registerMember({
  username,
  password,
  displayName
}: SignupInput): Promise<Member | null> {
  const path = storagePath('accounts', username.toLowerCase())
  if (await readRecord<Account>(path)) return null

  const member = { id: randomUUID(), displayName }
  const salt = randomBytes(16).toString('hex')
  const passwordHash = (await hashPassword(password, salt)).toString('hex')
  return (await insertRecord(path, { ...member, salt, passwordHash })) ? member : null
}

export async function authenticateMember({
  username,
  password
}: Credentials): Promise<Member | null> {
  const account = await readRecord<Account>(storagePath('accounts', username.toLowerCase()))
  const key = await hashPassword(password, account?.salt ?? '00000000000000000000000000000000')
  const expected = Buffer.from(account?.passwordHash ?? '00'.repeat(64), 'hex')
  if (!timingSafeEqual(key, expected) || !account) return null
  return { id: account.id, displayName: account.displayName }
}

function sessionPath(token: string | undefined) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null
  const digest = createHash('sha256').update(token).digest('hex')
  return storagePath('sessions', digest)
}

export async function currentMember(): Promise<Member | null> {
  const cookieStore = await cookies()
  const path = sessionPath(cookieStore.get(cookieName)?.value)
  if (!path) return null

  const session = await readRecord<Session>(path)
  if (!session) return null
  if (session.expiresAt <= Date.now()) {
    await rm(path, { force: true })
    return null
  }

  return session.member
}

export async function startSession(member: Member, secure: boolean) {
  const token = randomBytes(32).toString('hex')
  const session = { member, expiresAt: Date.now() + sessionSeconds * 1000 }
  const path = sessionPath(token)
  if (!path || !(await insertRecord(path, session))) throw new Error('세션을 생성하지 못했습니다.')

  const cookieStore = await cookies()
  const previous = sessionPath(cookieStore.get(cookieName)?.value)
  if (previous) await rm(previous, { force: true })
  cookieStore.set(cookieName, token, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: sessionSeconds
  })
}

export async function endSession() {
  const cookieStore = await cookies()
  const path = sessionPath(cookieStore.get(cookieName)?.value)
  if (path) await rm(path, { force: true })
  cookieStore.delete(cookieName)
}
