import 'server-only'
import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import type { PrismaClient } from '@/generated/prisma/client'
import { storedPostSchema } from '@/domain/posts/model'
import { passwordParameters } from '@/domain/auth/server/postgres-auth'

const accountSchema = z.object({
  id: z.string().min(1),
  displayName: z.string().min(1).max(24),
  salt: z.string().regex(/^[a-f0-9]{32}$/i),
  passwordHash: z.string().regex(/^[a-f0-9]{128}$/i)
})
const sessionSchema = z.object({
  expiresAt: z.number().finite(),
  member: z.object({ id: z.string() })
})
const adminSchema = z.object({
  expiresAt: z.number().finite(),
  username: z.string().min(1).optional()
})

async function records(directory: string) {
  try {
    const files = (await readdir(directory, { withFileTypes: true }))
      .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
      .map((entry) => entry.name)
      .sort()
    return await Promise.all(
      files.map(async (name) => ({
        name,
        data: JSON.parse(await readFile(join(directory, name), 'utf8')) as unknown
      }))
    )
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return []
    throw new Error('인증 원본 파일을 읽을 수 없습니다.')
  }
}

/** 원본을 읽기만 하며 작성자 연결·해시 형식·세션을 검증합니다. 비밀은 오류에 넣지 않습니다. */
export async function readImportSource(
  dbFile: string,
  authDirectory: string,
  adminDirectory = join(authDirectory, 'admin-sessions')
) {
  let posts
  let accounts
  let rawMemberSessions
  let rawAdminSessions
  const memberSessions: { tokenDigest: string; memberId: string; expiresAt: Date }[] = []
  const adminSessions: { tokenDigest: string; username: string; expiresAt: Date }[] = []
  try {
    posts = z
      .object({ posts: storedPostSchema.array() })
      .parse(JSON.parse(await readFile(dbFile, 'utf8'))).posts
    accounts = (await records(join(authDirectory, 'accounts'))).map(({ name, data }) => {
      const username = name.slice(0, -5)
      if (!/^[a-z0-9_-]{3,24}$/.test(username)) throw new Error('아이디 형식')
      return { ...accountSchema.parse(data), username }
    })
    const ids = new Set(accounts.map((account) => account.id))
    if (ids.size !== accounts.length || new Set(posts.map((post) => post.id)).size !== posts.length)
      throw new Error('중복 ID')
    if (posts.some((post) => post.authorId && !ids.has(post.authorId)))
      throw new Error('작성자 연결')
    rawMemberSessions = await records(join(authDirectory, 'sessions'))
    rawAdminSessions = await records(adminDirectory)
    for (const { name, data } of rawMemberSessions) {
      if (!/^[a-f0-9]{64}\.json$/.test(name)) throw new Error('세션 형식')
      const session = sessionSchema.parse(data)
      if (session.expiresAt <= Date.now()) continue
      if (!ids.has(session.member.id)) throw new Error('작성자 연결')
      memberSessions.push({
        tokenDigest: name.slice(0, -5),
        memberId: session.member.id,
        expiresAt: new Date(session.expiresAt)
      })
    }
    for (const { name, data } of rawAdminSessions) {
      if (!/^[a-f0-9]{64}\.json$/.test(name)) throw new Error('세션 형식')
      const session = adminSchema.parse(data)
      if (session.expiresAt <= Date.now() || !session.username) continue
      adminSessions.push({
        tokenDigest: name.slice(0, -5),
        username: session.username,
        expiresAt: new Date(session.expiresAt)
      })
    }
  } catch (error) {
    if (error instanceof Error && error.message === '작성자 연결')
      throw new Error('작성자 원본 계정이 없어 이관할 수 없습니다.')
    throw new Error('이관 원본 형식·중복·세션을 확인해 주세요. 원본은 변경하지 않았습니다.')
  }
  // 시간 필터 전 세션 원본도 포함하여 변경을 감지하고 단순 만료로 fingerprint가 바뀌지 않게 합니다.
  const fingerprint = createHash('sha256')
    .update(JSON.stringify({ posts, accounts, rawMemberSessions, rawAdminSessions }))
    .digest('hex')
  return { posts, accounts, memberSessions, adminSessions, fingerprint }
}

export type ImportSource = Awaited<ReturnType<typeof readImportSource>>

/** 같은 원본은 재실행하지 않고, 다른 내용의 기존 ID는 덮어쓰지 않고 전체 rollback합니다. */
export async function applyImport(db: PrismaClient, source: ImportSource) {
  return db.$transaction(
    async (tx) => {
      if (await tx.importBatch.findUnique({ where: { fingerprint: source.fingerprint } }))
        return false
      await tx.member.createMany({
        data: source.accounts.map((account) => ({ ...account, passwordParameters }))
      })
      for (const post of source.posts) {
        const { moderationHistory, ...data } = post
        await tx.post.create({ data: { ...data, createdAt: new Date(data.createdAt) } })
        for (const [index, event] of moderationHistory.entries()) {
          const admin = await tx.adminIdentity.upsert({
            where: { username: event.actor },
            create: { username: event.actor },
            update: {}
          })
          await tx.moderationEvent.create({
            data: {
              ...event,
              createdAt: new Date(event.createdAt),
              postId: post.id,
              targetPostId: post.id,
              postRevision: index + 1,
              actorId: admin.id
            }
          })
        }
      }
      await tx.memberSession.createMany({ data: source.memberSessions })
      for (const session of source.adminSessions) {
        const admin = await tx.adminIdentity.upsert({
          where: { username: session.username },
          create: { username: session.username },
          update: {}
        })
        await tx.adminSession.create({
          data: {
            tokenDigest: session.tokenDigest,
            adminId: admin.id,
            expiresAt: session.expiresAt
          }
        })
      }
      await tx.importBatch.create({
        data: {
          fingerprint: source.fingerprint,
          counts: { posts: source.posts.length, accounts: source.accounts.length }
        }
      })
      return true
    },
    { timeout: 60000 }
  )
}
