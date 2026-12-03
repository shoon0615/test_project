import 'server-only'
import { randomUUID } from 'node:crypto'
import { Prisma, type PrismaClient } from '@/generated/prisma/client'
import {
  postPageSize,
  postSchema,
  storedPostSchema,
  type PostInput,
  type PostAuthor,
  type ModerationInput
} from '../model'
import { ModerationConflict } from './errors'

type Query = {
  q: string
  page: number
  author?: 'all' | 'assigned' | 'unassigned'
  visibility?: 'all' | 'public' | 'hidden'
  sort?: 'title' | 'author' | 'createdAt'
  order?: 'asc' | 'desc'
}
type StoredRow = Prisma.PostGetPayload<{ include: { events: true } }>

function stored(row: StoredRow) {
  return storedPostSchema.parse({
    ...row,
    createdAt: row.createdAt.toISOString(),
    moderationHistory: row.events.map((event) => ({
      ...event,
      createdAt: event.createdAt.toISOString()
    }))
  })
}
function publicPost(row: { createdAt: Date }) {
  return postSchema.parse({ ...row, createdAt: row.createdAt.toISOString() })
}

/** 서버에서 검증한 입력을 받고 DB 조건과 트랜잭션으로 공개 경계를 지킵니다. */
export function createPostRepository(db: PrismaClient) {
  return {
    async findStored(id: string) {
      const row = await db.post.findUnique({
        where: { id },
        include: { events: { orderBy: { postRevision: 'asc' } } }
      })
      return row ? stored(row) : undefined
    },
    async find(id: string) {
      const row = await db.post.findFirst({ where: { id, visibility: 'public' } })
      return row ? publicPost(row) : undefined
    },
    async list() {
      return (
        await db.post.findMany({
          where: { visibility: 'public' },
          orderBy: [{ createdAt: 'desc' }, { id: 'asc' }]
        })
      ).map(publicPost)
    },
    async page(query: Query, admin = false) {
      const visibility = admin ? (query.visibility ?? 'all') : 'public'
      // ECMAScript trim()의 WhiteSpace/LineTerminator 전체를 SQL에도 명시합니다.
      const whitespace =
        '\t\n\v\f\r \u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'
      const author = Prisma.sql`btrim(coalesce(p."authorName", ''), ${whitespace})`
      const where = Prisma.sql`strpos(lower(p.title), lower(${query.q})) > 0
        AND (${visibility} = 'all' OR p.visibility::text = ${visibility})
        AND (${query.author ?? 'all'} = 'all' OR (CASE WHEN ${query.author ?? 'all'} = 'assigned' THEN length(${author}) > 0 ELSE length(${author}) = 0 END))`
      const sort =
        query.sort === 'title'
          ? Prisma.sql`p.title COLLATE "ko-KR-x-icu"`
          : query.sort === 'author'
            ? Prisma.sql`${author} COLLATE "ko-KR-x-icu"`
            : Prisma.sql`p."createdAt"`
      const direction = query.order === 'asc' ? Prisma.sql`ASC` : Prisma.sql`DESC`
      // 총개수와 현재 페이지를 같은 스냅샷에서 읽어 동시 변경 중에도 페이징을 맞춥니다.
      return db.$transaction(
        async (tx) => {
          const [count] = await tx.$queryRaw<{ total: bigint }[]>(
            Prisma.sql`SELECT count(*) AS total FROM board."Post" p WHERE ${where}`
          )
          const total = Number(count.total)
          const totalPages = Math.ceil(total / postPageSize)
          const page = Math.max(
            1,
            Math.min(Number.isSafeInteger(query.page) ? query.page : 1, totalPages || 1)
          )
          const rows = await tx.$queryRaw<Prisma.PostGetPayload<object>[]>(
            Prisma.sql`SELECT p.* FROM board."Post" p WHERE ${where} ORDER BY ${sort} ${direction}, p.id COLLATE "ko-KR-x-icu" ${direction} LIMIT ${postPageSize} OFFSET ${(page - 1) * postPageSize}`
          )
          return {
            posts: rows.map(publicPost),
            rows: rows.map((row) => ({ ...publicPost(row), visibility: row.visibility })),
            total,
            totalPages,
            page
          }
        },
        { isolationLevel: 'RepeatableRead' }
      )
    },
    async create(input: PostInput, author: PostAuthor) {
      return publicPost(
        await db.post.create({
          data: { id: randomUUID(), ...input, authorId: author.id, authorName: author.displayName }
        })
      )
    },
    async update(id: string, input: PostInput, memberId: string) {
      const rows = await db.post.updateManyAndReturn({
        where: { id, authorId: memberId, visibility: 'public' },
        data: input
      })
      return rows[0] ? publicPost(rows[0]) : undefined
    },
    async remove(id: string, memberId: string) {
      return (
        (await db.post.deleteMany({ where: { id, authorId: memberId, visibility: 'public' } }))
          .count === 1
      )
    },
    async moderate(id: string, input: ModerationInput, actor: string) {
      // revision 검사·상태 변경·운영 이력을 함께 커밋하거나 함께 되돌립니다.
      return db.$transaction(async (tx) => {
        const changed = await tx.post.updateMany({
          where: { id, revision: input.revision, visibility: { not: input.visibility } },
          data: { visibility: input.visibility, revision: { increment: 1 } }
        })
        if (!changed.count) {
          if (!(await tx.post.findUnique({ where: { id }, select: { id: true } }))) return undefined
          throw new ModerationConflict(
            '게시글 상태가 변경되었습니다. 새로고침 후 다시 확인해 주세요.'
          )
        }
        const admin = await tx.adminIdentity.upsert({
          where: { username: actor },
          create: { username: actor },
          update: {}
        })
        await tx.moderationEvent.create({
          data: {
            id: randomUUID(),
            postId: id,
            targetPostId: id,
            actorId: admin.id,
            actor,
            visibility: input.visibility,
            reason: input.reason,
            postRevision: input.revision + 1
          }
        })
        const row = await tx.post.findUniqueOrThrow({
          where: { id },
          include: { events: { orderBy: { postRevision: 'asc' } } }
        })
        return stored(row)
      })
    }
  }
}
