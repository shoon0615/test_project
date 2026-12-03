import 'server-only'
import { createHash } from 'node:crypto'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/generated/prisma/client'

/** DB 비밀은 호출자가 서버에서 검증해 전달합니다. 요청마다 연결을 만들지 않습니다. */
export function createDatabase(connectionString: string) {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString, max: 3, connectionTimeoutMillis: 10_000 })
  })
}

const state = globalThis as typeof globalThis & {
  boardDatabase?: ReturnType<typeof createDatabase>
  boardDatabaseFingerprint?: string
}

/** 한 서버 프로세스에서 동일 DB 연결 풀을 재사용합니다. */
export function sharedDatabase(connectionString: string) {
  const fingerprint = createHash('sha256').update(connectionString).digest('hex')
  if (state.boardDatabase) {
    if (state.boardDatabaseFingerprint !== fingerprint)
      throw new Error('DB 연결 설정이 변경되었습니다. 서버를 재시작해 주세요.')
    return state.boardDatabase
  }
  const client = createDatabase(connectionString)
  state.boardDatabaseFingerprint = fingerprint
  return (state.boardDatabase = client)
}
