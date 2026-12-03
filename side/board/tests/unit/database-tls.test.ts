import { rootCertificates } from 'node:tls'
import { expect, test, vi } from 'vitest'

vi.mock('server-only', () => ({}))

import { databasePoolOptions } from '@/common/server/database'

const ca = rootCertificates[0]!
const url =
  'postgresql://user:secret@db.example.com:6543/postgres?sslmode=verify-full&pgbouncer=true'

test('배포 CA를 적용해도 인증서와 호스트 검증을 유지한다', () => {
  const options = databasePoolOptions(url, ca)
  expect(options.ssl).toEqual({ ca, rejectUnauthorized: true })
  const parsed = new URL(options.connectionString!)
  expect(parsed.searchParams.has('sslmode')).toBe(false)
  expect(parsed.searchParams.get('pgbouncer')).toBe('true')
  expect(options.max).toBe(3)
})

test('CA 환경 변수가 없으면 기존 로컬 인증서 파일 방식을 유지한다', () => {
  const localUrl = url + '&sslrootcert=/local/cert.crt'
  expect(databasePoolOptions(localUrl).connectionString).toBe(localUrl)
  expect(databasePoolOptions(localUrl).ssl).toBeUndefined()
})

test('배포 CA는 URL의 로컬 인증서 경로와 SSL 옵션에 덮어써지지 않는다', () => {
  const options = databasePoolOptions(url + '&sslrootcert=/local/cert.crt&ssl=false', ca)
  expect(options.connectionString).not.toMatch(/ssl/)
  expect(options.ssl).toEqual({ ca, rejectUnauthorized: true })
})

test.each(['disable', 'require', 'no-verify'])(
  '배포 CA에서 약한 SSL 설정 %s를 거부한다',
  (mode) => {
    expect(() => databasePoolOptions(url.replace('verify-full', mode), ca)).toThrow('verify-full')
  }
)

test('잘못된 PEM 오류에 인증서나 연결 비밀을 노출하지 않는다', () => {
  expect(() => databasePoolOptions(url, 'private-value')).toThrow('BOARD_DATABASE_CA')
  try {
    databasePoolOptions(url, 'private-value')
  } catch (error) {
    expect(String(error)).not.toMatch(/secret|private-value/)
  }
})
