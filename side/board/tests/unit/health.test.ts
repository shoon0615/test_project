import { afterEach, expect, test, vi } from 'vitest'
vi.mock('server-only', () => ({}))
const database = vi.hoisted(() => ({
  postgresEnabled: vi.fn(() => true),
  getDatabase: vi.fn(),
  query: vi.fn()
}))
vi.mock('@/domain/database', () => database)
import { GET } from '@/app/api/health/route'

afterEach(() => vi.restoreAllMocks())
test('운영 DB 응답을 확인하고 캐시하지 않는다', async () => {
  database.getDatabase.mockReturnValue({
    $queryRaw: database.query.mockResolvedValue([{ result: 1 }])
  })
  const response = await GET()
  expect(response.status).toBe(200)
  expect(response.headers.get('Cache-Control')).toBe('no-store')
  expect(await response.json()).toEqual({ status: 'ok' })
  expect(database.query).toHaveBeenCalledOnce()
})
test('DB 장애는 비밀 대신 요청 ID와 503으로 알린다', async () => {
  database.getDatabase.mockReturnValue({
    $queryRaw: database.query.mockRejectedValue(new Error('private-db-url'))
  })
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const response = await GET()
  expect(response.status).toBe(503)
  const body = await response.json()
  expect(body.status).toBe('unavailable')
  expect(body.requestId).toEqual(expect.any(String))
  expect(JSON.stringify(body)).not.toContain('private-db-url')
  expect(JSON.stringify(warning.mock.calls)).not.toContain('private-db-url')
})
