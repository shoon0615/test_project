import { test, expect } from '@playwright/test'
import { parseServerEnvironment } from '../src/config/env-schema'
import { paths } from '../src/config/paths'
import { requestJson, ResponseFormatError } from '../src/common/lib/http-client'
import { postSchema } from '../src/domain/posts/model'

test('서버 환경은 URL을 검증하고 비밀 값을 오류에 노출하지 않는다', () => {
  expect(parseServerEnvironment({}).JSON_SERVER_URL).toBe('http://127.0.0.1:3001')
  expect(() => parseServerEnvironment({ JSON_SERVER_URL: 'file:///private' })).toThrow(
    'JSON_SERVER_URL'
  )
  try {
    parseServerEnvironment({ BOARD_ADMIN_PASSWORD: '', BOARD_ADMIN_USER: 'private-user' })
    throw new Error('잘못된 환경을 허용했습니다.')
  } catch (error) {
    expect(String(error)).toContain('BOARD_ADMIN_PASSWORD')
    expect(String(error)).not.toContain('private-user')
  }
})

test('경로 생성은 ID를 인코딩하고 FO·BO URL을 분리한다', () => {
  expect(paths.posts.detail('한글/글?')).toBe('/posts/%ED%95%9C%EA%B8%80%2F%EA%B8%80%3F')
  expect(paths.admin.post('a/b')).toBe('/admin/posts/a%2Fb')
  expect(paths.api.post('a/b')).toBe('/api/posts/a%2Fb')
  expect(paths.admin.login(true)).toBe('/admin/login?error=1')
  expect(paths.posts.list('한글 검색', 2)).toBe('/?q=%ED%95%9C%EA%B8%80+%EA%B2%80%EC%83%89&page=2')
})

test('정상 HTTP 응답이라도 잘못된 JSON·게시글 계약은 거부한다', async () => {
  const originalFetch = globalThis.fetch
  try {
    globalThis.fetch = async () => Response.json({ title: '누락된 필드' })
    await expect(requestJson('/api/posts/id', postSchema)).rejects.toBeInstanceOf(
      ResponseFormatError
    )
    globalThis.fetch = async () => new Response('not-json')
    await expect(requestJson('/api/posts/id', postSchema)).rejects.toBeInstanceOf(
      ResponseFormatError
    )
    const post = { id: 'id', title: '제목', content: '본문', createdAt: '2026-12-02T00:00:00.000Z' }
    globalThis.fetch = async () => Response.json(post)
    await expect(requestJson('/api/posts/id', postSchema)).resolves.toEqual(post)
  } finally {
    globalThis.fetch = originalFetch
  }
})
