import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createDatabase } from '../src/common/server/database'
import { createPostgresLimitStore } from '../src/domain/auth/server/request-limit'

test('두 DB Client의 동시 인증 요청도 한도를 공유하고 만료 후 재허용한다', async () => {
  const url = process.env.TEST_DATABASE_URL
  if (
    !url ||
    !['localhost', '127.0.0.1'].includes(new URL(url).hostname) ||
    new URL(url).pathname !== '/board_test'
  )
    throw new Error('전용 로컬 DB가 필요합니다.')
  const runtimeUrl = new URL(url)
  runtimeUrl.searchParams.set('options', '-c role=board_runtime')
  const first = createDatabase(runtimeUrl.toString())
  const second = createDatabase(runtimeUrl.toString())
  const key = 'limit-integration-' + randomUUID()
  try {
    const stores = [createPostgresLimitStore(first), createPostgresLimitStore(second)]
    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) => stores[i % 2].consume(key, 10))
    )
    assert.equal(results.filter((r) => r.allowed).length, 10)
    assert.ok(results.every((r) => r.retryAfter > 0 && r.retryAfter <= 300))
    await first.$executeRaw`UPDATE board."RequestLimit" SET "expiresAt" = CURRENT_TIMESTAMP - INTERVAL '1 second' WHERE key = ${key}`
    assert.equal((await stores[1].consume(key, 10)).allowed, true)
  } finally {
    await first.$executeRaw`DELETE FROM board."RequestLimit" WHERE key = ${key}`
    await Promise.all([first.$disconnect(), second.$disconnect()])
  }
})
