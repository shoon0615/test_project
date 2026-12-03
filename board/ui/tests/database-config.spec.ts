import { test, expect } from '@playwright/test'
import { parseServerEnvironment } from '../src/config/env-schema'

test('기본 저장은 JSON이며 PostgreSQL 선택 시에만 유효한 DB 주소를 요구한다', () => {
  expect(parseServerEnvironment({}).BOARD_STORAGE).toBe('json')
  expect(() => parseServerEnvironment({ BOARD_STORAGE: 'postgres' })).toThrow('DATABASE_URL')
  expect(() => parseServerEnvironment({ BOARD_STORAGE: 'other' })).toThrow('BOARD_STORAGE')
  const secret = 'postgresql://user:private-password@localhost/board?schema=board'
  expect(
    parseServerEnvironment({ BOARD_STORAGE: 'postgres', DATABASE_URL: secret }).DATABASE_URL
  ).toBe(secret)
  try {
    parseServerEnvironment({ BOARD_STORAGE: 'postgres', DATABASE_URL: 'https://private-password' })
    throw new Error('잘못된 DB 주소를 허용했습니다.')
  } catch (error) {
    expect(String(error)).toContain('DATABASE_URL')
    expect(String(error)).not.toContain('private-password')
  }
})

test('원격 PostgreSQL 주소는 인증서 검증 TLS를 명시해야 한다', () => {
  const remote = 'postgresql://user:private-password@db.example.com/postgres'
  for (const url of [remote, remote + '?sslmode=require', remote + '?sslmode=no-verify']) {
    expect(() => parseServerEnvironment({ BOARD_STORAGE: 'postgres', DATABASE_URL: url })).toThrow(
      'DATABASE_URL'
    )
  }
  expect(
    parseServerEnvironment({
      BOARD_STORAGE: 'postgres',
      DATABASE_URL: remote + '?sslmode=verify-full'
    }).DATABASE_URL
  ).toContain('verify-full')
})
