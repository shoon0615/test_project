import 'server-only'
import { createHash } from 'node:crypto'
import { isIP } from 'node:net'
import type { PrismaClient } from '@/generated/prisma/client'
import { getDatabase, postgresEnabled } from '@/domain/database'
import { noStoreJson } from '@/common/server/json-response'

const windowMs = 5 * 60 * 1000
type LimitResult = { allowed: boolean; retryAfter: number }
type LimitStore = { consume(key: string, limit: number): Promise<LimitResult> }

/** JSON 개발 모드 전용입니다. 운영 PostgreSQL 모드에서는 사용하지 않습니다. */
export function createMemoryLimitStore(clock = Date.now): LimitStore {
  const buckets = new Map<string, { attempts: number; expiresAt: number }>()
  return {
    async consume(key, limit) {
      const now = clock()
      for (const [id, bucket] of buckets) if (bucket.expiresAt <= now) buckets.delete(id)
      let bucket = buckets.get(key)
      if (!bucket) {
        if (buckets.size >= 10_000) throw new Error('인증 요청 저장 한도에 도달했습니다.')
        bucket = { attempts: 0, expiresAt: now + windowMs }
        buckets.set(key, bucket)
      }
      bucket.attempts = Math.min(bucket.attempts + 1, limit + 1)
      return {
        allowed: bucket.attempts <= limit,
        retryAfter: Math.max(1, Math.ceil((bucket.expiresAt - now) / 1000))
      }
    }
  }
}

/** 한 SQL의 원자적 증가로 동시 요청과 여러 서버의 제한 우회를 막습니다. */
export function createPostgresLimitStore(db: PrismaClient): LimitStore {
  return {
    async consume(key, limit) {
      const [row] = await db.$queryRaw<{ attempts: number; retryAfter: number }[]>`
        INSERT INTO board."RequestLimit" (key, attempts, "expiresAt")
        VALUES (${key}, 1, CURRENT_TIMESTAMP + INTERVAL '5 minutes')
        ON CONFLICT (key) DO UPDATE SET
          attempts = CASE WHEN "RequestLimit"."expiresAt" <= CURRENT_TIMESTAMP THEN 1
            ELSE LEAST("RequestLimit".attempts + 1, ${limit + 1}) END,
          "expiresAt" = CASE WHEN "RequestLimit"."expiresAt" <= CURRENT_TIMESTAMP
            THEN CURRENT_TIMESTAMP + INTERVAL '5 minutes' ELSE "RequestLimit"."expiresAt" END
        RETURNING attempts, LEAST(300, GREATEST(1, CEIL(EXTRACT(EPOCH FROM ("expiresAt" - clock_timestamp())))))::integer AS "retryAfter"
      `
      return { allowed: row.attempts <= limit, retryAfter: row.retryAfter }
    }
  }
}

const developmentStore = createMemoryLimitStore()
const digest = (value: string) => createHash('sha256').update(value).digest('hex')

/** Vercel이 덮어쓴 IP만 사용합니다. 다른 프록시는 별도 신뢰 설정 전까지 공통 버킷을 씁니다. */
export async function checkAuthLimit(
  request: Request,
  scope: 'login' | 'signup' | 'admin',
  username: string,
  store?: LimitStore
) {
  try {
    const backend =
      store ?? (postgresEnabled() ? createPostgresLimitStore(getDatabase()) : developmentStore)
    const forwarded =
      process.env.VERCEL === '1'
        ? request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim()
        : undefined
    const ip = forwarded && isIP(forwarded) ? forwarded : 'shared'
    const keys: [string, number][] = [[`${scope}:ip:${digest(ip)}`, scope === 'signup' ? 10 : 60]]
    if (scope !== 'signup')
      keys.push([`${scope}:account:${digest(username.trim().toLowerCase())}`, 10])
    for (const [key, limit] of keys) {
      const result = await backend.consume(key, limit)
      if (!result.allowed) {
        const response = noStoreJson(
          { error: '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.' },
          429
        )
        response.headers.set('Retry-After', String(result.retryAfter))
        return response
      }
    }
    return null
  } catch {
    console.warn(JSON.stringify({ event: 'auth_limit_unavailable', scope }))
    return noStoreJson(
      { error: '인증을 잠시 사용할 수 없습니다. 잠시 후 다시 시도해 주세요.' },
      503
    )
  }
}
