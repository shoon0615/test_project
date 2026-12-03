import 'server-only'
import type { PrismaClient } from '@/generated/prisma/client'
import { Prisma } from '@/generated/prisma/client'
import type { Member } from '../model'

/** 해시 생성·DB 기록·기존 데이터 이관이 같은 암호 파라미터를 사용해야 합니다. */
export const passwordParameters = { N: 2 ** 15, r: 8, p: 3, keylen: 64, maxmem: 64 * 1024 * 1024 }
type Account = Member & { username: string; salt: string; passwordHash: string }

/** 쿠키·암호 검증과 분리된 DB 인증 저장소입니다. 원문 세션 토큰은 받지 않습니다. */
export function createAuthRepository(db: PrismaClient) {
  return {
    async insertAccount(account: Account) {
      try {
        await db.member.create({
          data: { ...account, username: account.username.toLowerCase(), passwordParameters }
        })
        return true
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
          return false
        throw error
      }
    },
    account(username: string) {
      return db.member.findUnique({ where: { username: username.toLowerCase() } })
    },
    async startMemberSession(
      tokenDigest: string,
      memberId: string,
      expiresAt: Date,
      previous?: string
    ) {
      await db.$transaction(async (tx) => {
        await tx.memberSession.create({ data: { tokenDigest, memberId, expiresAt } })
        if (previous) await tx.memberSession.deleteMany({ where: { tokenDigest: previous } })
      })
    },
    async memberSession(tokenDigest: string): Promise<Member | null> {
      const session = await db.memberSession.findUnique({
        where: { tokenDigest },
        select: { expiresAt: true, member: { select: { id: true, displayName: true } } }
      })
      if (!session) return null
      if (session.expiresAt <= new Date()) {
        await db.memberSession.deleteMany({ where: { tokenDigest } })
        return null
      }
      return { id: session.member.id, displayName: session.member.displayName }
    },
    async deleteMemberSession(tokenDigest: string) {
      await db.memberSession.deleteMany({ where: { tokenDigest } })
    },
    async startAdminSession(
      tokenDigest: string,
      username: string,
      expiresAt: Date,
      previous?: string
    ) {
      await db.$transaction(async (tx) => {
        const admin = await tx.adminIdentity.upsert({
          where: { username },
          create: { username },
          update: {}
        })
        await tx.adminSession.create({ data: { tokenDigest, adminId: admin.id, expiresAt } })
        if (previous) await tx.adminSession.deleteMany({ where: { tokenDigest: previous } })
      })
    },
    async adminSession(tokenDigest: string) {
      const session = await db.adminSession.findUnique({
        where: { tokenDigest },
        include: { admin: true }
      })
      if (!session) return null
      if (session.expiresAt <= new Date()) {
        await db.adminSession.deleteMany({ where: { tokenDigest } })
        return null
      }
      return { username: session.admin.username }
    },
    async deleteAdminSession(tokenDigest: string) {
      await db.adminSession.deleteMany({ where: { tokenDigest } })
    },
    async pruneExpiredSessions() {
      const now = new Date()
      return db.$transaction([
        db.memberSession.deleteMany({ where: { expiresAt: { lte: now } } }),
        db.adminSession.deleteMany({ where: { expiresAt: { lte: now } } }),
        db.requestLimit.deleteMany({ where: { expiresAt: { lte: now } } })
      ])
    }
  }
}
