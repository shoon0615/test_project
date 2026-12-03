import { test as base, expect, type Page } from '@playwright/test'
import { startTestServer } from './test-server.mjs'
import { conditionsUrl, loadConditions } from '../src/features/admin-posts/search-params'

const test = base.extend<{}, { testServer: Awaited<ReturnType<typeof startTestServer>> }>({
  testServer: [
    async ({}, use) => {
      const server = await startTestServer()
      try {
        await use(server)
      } finally {
        await server.close()
      }
    },
    { scope: 'worker' }
  ],
  baseURL: async ({ testServer }, use) => use(testServer.address)
})

async function login(page: Page) {
  await page.goto('/admin/login')
  await page.getByLabel('관리자 아이디').fill('admin')
  await page.getByLabel('비밀번호').fill('browser-test-password')
  await page.getByRole('button', { name: '로그인', exact: true }).click()
  await expect(page.getByRole('heading', { name: '관리자 게시글 목록' })).toBeVisible()
}

test('공개 상태 URL 조건을 복원하고 잘못된 값은 전체로 해석한다', () => {
  const conditions = loadConditions({ visibility: 'hidden', page: '2' })
  expect(conditions).toMatchObject({ visibility: 'hidden', page: 2 })
  expect(
    loadConditions(new URL(conditionsUrl(conditions), 'http://localhost').searchParams)
  ).toEqual(conditions)
  expect(loadConditions({ visibility: 'invalid' })).toMatchObject({ visibility: 'all' })
})

test('관리자만 숨김·복구하며 FO 차단·이력·revision·저장 실패를 검증한다', async ({
  page,
  playwright,
  testServer
}) => {
  const publicClient = await playwright.request.newContext({ baseURL: testServer.address })
  try {
    const endpoint = '/api/admin/posts/browser-12/moderation'
    const input = { visibility: 'hidden', reason: '운영 검토', revision: 0 }
    expect((await publicClient.post(endpoint, { data: input })).status()).toBe(401)
    const signup = await publicClient.post('/api/auth/signup', {
      data: { username: 'moderation-member', password: 'test-password-123', displayName: '회원' }
    })
    expect(signup.status()).toBe(201)
    expect((await publicClient.post(endpoint, { data: input })).status()).toBe(401)
    await login(page)
    expect(
      (
        await page.request.post(endpoint, {
          data: input,
          headers: { origin: 'https://evil.example' }
        })
      ).status()
    ).toBe(403)
    expect((await page.request.post(endpoint, { data: { ...input, reason: ' ' } })).status()).toBe(
      400
    )
    expect(
      (await page.request.post(endpoint, { data: { ...input, actor: 'forged' } })).status()
    ).toBe(400)
    expect(
      (await page.request.post('/api/admin/posts/missing/moderation', { data: input })).status()
    ).toBe(404)
    await testServer.setFailure(true)
    expect((await page.request.post(endpoint, { data: input })).status()).toBe(503)
    await testServer.setFailure(false)
    const response = await page.request.post(endpoint, { data: input })
    expect(response.status()).toBe(200)
    const hidden = await response.json()
    expect(hidden).toMatchObject({ visibility: 'hidden', revision: 1 })
    expect(hidden.moderationHistory).toHaveLength(1)
    expect(hidden.moderationHistory[0]).toMatchObject({
      actor: 'admin',
      reason: '운영 검토',
      visibility: 'hidden'
    })
    expect(Number.isNaN(Date.parse(hidden.moderationHistory[0].createdAt))).toBe(false)
    expect((await publicClient.get('/api/posts/browser-12')).status()).toBe(404)
    expect((await publicClient.get('/posts/browser-12')).status()).toBe(404)
    expect(
      (
        await publicClient.put('/api/posts/browser-12', {
          data: { title: '변경', content: '본문' }
        })
      ).status()
    ).toBe(404)
    expect((await publicClient.delete('/api/posts/browser-12')).status()).toBe(404)
    const publicPosts = await (await publicClient.get('/api/posts')).json()
    expect(publicPosts.some((post: { id: string }) => post.id === 'browser-12')).toBe(false)
    const search = await (await publicClient.get('/api/posts?q=게시글%2012')).json()
    expect(search.totalPosts).toBe(0)
    const filtered = await (await page.request.get('/api/admin/posts?visibility=hidden')).json()
    expect(filtered.total).toBe(1)
    expect(filtered.rows[0]).toMatchObject({ id: 'browser-12', visibility: 'hidden' })
    expect((await page.request.post(endpoint, { data: input })).status()).toBe(409)
    const restore = { visibility: 'public', reason: '검토 완료', revision: 1 }
    const competing = await Promise.all([
      page.request.post(endpoint, { data: restore }),
      page.request.post(endpoint, { data: restore })
    ])
    expect(competing.map((result) => result.status()).sort()).toEqual([200, 409])
    const restored = await competing.find((result) => result.status() === 200)!.json()
    expect(restored.moderationHistory).toHaveLength(2)
    const publicPost = await (await publicClient.get('/api/posts/browser-12')).json()
    expect(publicPost).not.toHaveProperty('moderationHistory')
    expect(publicPost).not.toHaveProperty('revision')
    expect((await publicClient.get('/posts/browser-12')).status()).toBe(200)
    const created = await publicClient.post('/api/posts', {
      data: { title: '소유 글', content: '작성자 차단 검증' }
    })
    expect(created.status()).toBe(201)
    const own = await created.json()
    const ownEndpoint = `/api/admin/posts/${own.id}/moderation`
    expect((await page.request.post(ownEndpoint, { data: input })).status()).toBe(200)
    expect((await publicClient.get(`/api/posts/${own.id}`)).status()).toBe(404)
    expect(
      (
        await publicClient.put(`/api/posts/${own.id}`, { data: { title: '우회', content: '우회' } })
      ).status()
    ).toBe(404)
    expect((await publicClient.delete(`/api/posts/${own.id}`)).status()).toBe(404)
    expect((await page.request.post(ownEndpoint, { data: restore })).status()).toBe(200)
    expect((await publicClient.delete(`/api/posts/${own.id}`)).status()).toBe(204)
  } finally {
    await testServer.setFailure(false)
    await publicClient.dispose()
  }
})

test('BO 상세 폼·상태 필터·캐시 갱신·운영 이력을 제공한다', async ({ page, testServer }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await login(page)
  await page.getByRole('link', { name: '검증 게시글 11', exact: true }).click()
  await expect(page.getByText('운영 기록이 없습니다.')).toBeVisible()
  await page.getByRole('button', { name: '숨김', exact: true }).click()
  await expect(page.getByText('사유를 입력해 주세요.')).toBeVisible()
  await page.getByLabel('처리 사유').fill('브라우저 숨김 검증')
  await testServer.setFailure(true)
  await page.getByRole('button', { name: '숨김', exact: true }).click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText('저장소')
  await expect(page.getByLabel('처리 사유')).toHaveValue('브라우저 숨김 검증')
  await testServer.setFailure(false)
  await page.getByRole('button', { name: '숨김', exact: true }).click()
  await expect(page.getByRole('button', { name: '복구', exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: '운영 기록' })).toContainText('브라우저 숨김 검증')
  await page.getByRole('link', { name: '관리자 목록', exact: true }).click()
  await page.getByRole('combobox', { name: '공개 상태' }).click()
  await page.getByRole('option', { name: '숨김', exact: true }).click()
  await page.getByRole('button', { name: '검색', exact: true }).click()
  await expect(page).toHaveURL(/visibility=hidden/)
  await expect(page.getByRole('status')).toContainText('1개')
  await page.reload()
  await page.getByRole('link', { name: '검증 게시글 11', exact: true }).click()
  await page.getByLabel('처리 사유').fill('브라우저 복구 검증')
  await page.getByRole('button', { name: '복구', exact: true }).click()
  await expect(page.getByRole('button', { name: '숨김', exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: '운영 기록' }).getByRole('listitem')).toHaveCount(2)
  await page.goBack()
  await expect(page).toHaveURL(/visibility=hidden/)
  await expect(page.getByRole('status')).toContainText('게시글이 없습니다.')
  await expect(page.getByRole('link', { name: '검증 게시글 11', exact: true })).toHaveCount(0)
  expect(errors).toEqual([])
})
