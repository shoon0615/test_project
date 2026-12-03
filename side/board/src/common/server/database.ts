import 'server-only'
import { createHash, X509Certificate } from 'node:crypto'
import type { PoolConfig } from 'pg'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@/generated/prisma/client'

/** 로컬은 인증서 파일, 배포 환경은 PEM 환경 변수로 동일한 TLS 검증을 사용합니다. */
export function databasePoolOptions(connectionString: string, certificate?: string): PoolConfig {
  const options: PoolConfig = { connectionString, max: 3, connectionTimeoutMillis: 10_000 }
  if (!certificate) return options
  try {
    new X509Certificate(certificate)
  } catch {
    throw new Error('BOARD_DATABASE_CA 인증서 형식을 확인해 주세요.')
  }
  const url = new URL(connectionString)
  if (url.searchParams.get('sslmode') !== 'verify-full')
    throw new Error('DATABASE_URL에 sslmode=verify-full이 필요합니다.')
  // pg는 URL의 SSL 옵션으로 아래 ssl 객체를 덮어씁니다. 검증 후 한곳에서 설정합니다.
  for (const key of [...url.searchParams.keys()])
    if (key.startsWith('ssl') || key === 'uselibpqcompat') url.searchParams.delete(key)
  return {
    ...options,
    connectionString: url.toString(),
    ssl: { ca: certificate, rejectUnauthorized: true }
  }
}

/** DB 비밀은 호출자가 서버에서 검증해 전달합니다. 요청마다 연결을 만들지 않습니다. */
export function createDatabase(
  connectionString: string,
  certificate = process.env.BOARD_DATABASE_CA
) {
  return new PrismaClient({
    adapter: new PrismaPg(databasePoolOptions(connectionString, certificate))
  })
}

const state = globalThis as typeof globalThis & {
  boardDatabase?: ReturnType<typeof createDatabase>
  boardDatabaseFingerprint?: string
}

/** 한 서버 프로세스에서 동일 DB 연결 풀을 재사용합니다. */
export function sharedDatabase(connectionString: string) {
  const fingerprint = createHash('sha256')
    .update(JSON.stringify([connectionString, process.env.BOARD_DATABASE_CA]))
    .digest('hex')
  if (state.boardDatabase) {
    if (state.boardDatabaseFingerprint !== fingerprint)
      throw new Error('DB 연결 설정이 변경되었습니다. 서버를 재시작해 주세요.')
    return state.boardDatabase
  }
  const client = createDatabase(connectionString)
  state.boardDatabaseFingerprint = fingerprint
  return (state.boardDatabase = client)
}
