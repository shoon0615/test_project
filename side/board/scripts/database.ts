import { config } from 'dotenv'
import { chmod, cp, mkdir } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { createDatabase } from '../src/common/server/database'
import { parseServerEnvironment } from '../src/config/env-schema'
import { readImportSource, applyImport } from '../src/domain/import/server/import-data'
import { createAuthRepository } from '../src/domain/auth/server/postgres-auth'

config({ path: ['.env.local', '.env'], quiet: true })

/** 비밀은 출력하지 않으며, 이관은 기본 dry-run·명시적 대상 확인 후에만 적용합니다. */
async function main() {
  const command = process.argv[2] ?? 'check'
  const environment = parseServerEnvironment(process.env)
  const authDirectory = environment.BOARD_AUTH_DIR ?? resolve('.board-auth')
  const adminDirectory = environment.BOARD_ADMIN_AUTH_DIR ?? join(authDirectory, 'admin-sessions')
  const source =
    command === 'import'
      ? await readImportSource(resolve('db.json'), authDirectory, adminDirectory)
      : undefined
  if (source && !process.argv.includes('--apply')) {
    console.log(
      JSON.stringify({
        mode: 'dry-run',
        posts: source.posts.length,
        accounts: source.accounts.length,
        memberSessions: source.memberSessions.length,
        adminSessions: source.adminSessions.length,
        history: source.posts.reduce((sum, post) => sum + post.moderationHistory.length, 0)
      })
    )
    return
  }
  if (!environment.DATABASE_URL)
    throw new Error('DATABASE_URL을 로컬 .env.local 또는 .env에 설정해 주세요.')
  const address = new URL(environment.DATABASE_URL)
  const target = address.hostname + address.pathname
  if (source) {
    const requestedTarget = process.argv[process.argv.indexOf('--target') + 1]
    if (!process.argv.includes('--target') || requestedTarget !== target)
      throw new Error(
        '적용하려면 --target에 DB 호스트/DB명을 명시해 주세요. 비밀번호는 인자에 넣지 않습니다.'
      )
    const backup = resolve('.board-backups', new Date().toISOString().replaceAll(':', '-'))
    await mkdir(backup, { recursive: true, mode: 0o700 })
    await cp(resolve('db.json'), join(backup, 'db.json'))
    await chmod(join(backup, 'db.json'), 0o600)
    await cp(authDirectory, join(backup, 'auth'), { recursive: true })
    if (resolve(adminDirectory) !== resolve(authDirectory, 'admin-sessions'))
      await cp(adminDirectory, join(backup, 'admin-auth'), { recursive: true })
    console.log('원본 백업을 .board-backups에 보존했습니다.')
  }
  const db = createDatabase(environment.DATABASE_URL)
  try {
    if (source) console.log(JSON.stringify({ imported: await applyImport(db, source) }))
    else if (command === 'prune') {
      const result = await createAuthRepository(db).pruneExpiredSessions()
      console.log(
        JSON.stringify({
          removedMemberSessions: result[0].count,
          removedAdminSessions: result[1].count,
          removedRequestLimits: result[2].count
        })
      )
    } else if (command === 'check') {
      await db.$queryRaw`SELECT 1`
      console.log(
        JSON.stringify({
          connected: true,
          posts: await db.post.count(),
          members: await db.member.count()
        })
      )
    } else throw new Error('지원하지 않는 DB 명령입니다.')
  } finally {
    await db.$disconnect()
  }
}

main().catch(() => {
  // Prisma/pg 오류에는 연결 주소·쿼리·계정 정보가 들어갈 수 있어 출력하지 않습니다.
  console.error(
    'DB 작업에 실패했습니다. 연결·권한·migration·원본 계정·충돌을 확인해 주세요. 비밀 값은 출력하지 않습니다.'
  )
  process.exitCode = 1
})
