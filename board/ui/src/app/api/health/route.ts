import { randomUUID } from 'node:crypto'
import { getDatabase, postgresEnabled } from '@/domain/database'
import { noStoreJson } from '@/common/server/json-response'

export const dynamic = 'force-dynamic'

/** 운영 DB 연결만 확인합니다. 계정·연결 주소·SQL 오류를 공개하지 않습니다. */
export async function GET() {
  try {
    if (postgresEnabled()) await getDatabase().$queryRaw`SELECT 1`
    return noStoreJson({ status: 'ok' })
  } catch {
    const requestId = randomUUID()
    console.warn(JSON.stringify({ event: 'health_check_failed', requestId }))
    return noStoreJson({ status: 'unavailable', requestId }, 503)
  }
}
