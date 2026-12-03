import { afterEach, expect, test, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import { checkAuthLimit, createMemoryLimitStore } from '@/domain/auth/server/request-limit'

afterEach(() => vi.unstubAllEnvs())

test('허용 횟수 이후 차단하고 창이 지나면 다시 허용한다', async () => {
  let now = 0
  const store = createMemoryLimitStore(() => now)
  expect((await store.consume('key', 2)).allowed).toBe(true)
  expect((await store.consume('key', 2)).allowed).toBe(true)
  expect(await store.consume('key', 2)).toEqual({ allowed: false, retryAfter: 300 })
  now = 300_000
  expect((await store.consume('key', 2)).allowed).toBe(true)
})

test('동일 계정의 대소문자와 공백으로 로그인 제한을 우회할 수 없다', async () => {
  const store = createMemoryLimitStore()
  const request = new Request('https://example.com')
  for (let i = 0; i < 10; i++)
    expect(await checkAuthLimit(request, 'login', 'Alice', store)).toBeNull()
  const response = await checkAuthLimit(request, 'login', ' alice ', store)
  expect(response?.status).toBe(429)
  expect(Number(response?.headers.get('Retry-After'))).toBeGreaterThan(0)
  expect(response?.headers.get('Cache-Control')).toBe('no-store')
})

test('Vercel 외 환경에서는 임의 전달 헤더를 신뢰하지 않는다', async () => {
  vi.stubEnv('VERCEL', '')
  const store = createMemoryLimitStore()
  for (let i = 0; i < 10; i++) {
    const request = new Request('https://example.com', {
      headers: { 'x-forwarded-for': `1.2.3.${i}` }
    })
    expect(await checkAuthLimit(request, 'signup', String(i), store)).toBeNull()
  }
  expect(
    (await checkAuthLimit(new Request('https://example.com'), 'signup', 'other', store))?.status
  ).toBe(429)
})

test('저장소 오류 시 인증을 계속하지 않고 비밀 없는 503을 반환한다', async () => {
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
  try {
    const response = await checkAuthLimit(new Request('https://example.com'), 'admin', 'admin', {
      consume: async () => {
        throw new Error('database-secret')
      }
    })
    expect(response?.status).toBe(503)
    expect(await response?.text()).not.toContain('database-secret')
    expect(JSON.stringify(warning.mock.calls)).not.toContain('database-secret')
  } finally {
    warning.mockRestore()
  }
})
