import { test as base, expect, type Page } from '@playwright/test'
import { startTestServer } from './test-server.mjs'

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

async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}

test('FO 카드형 인증과 읽기 영역은 모바일에서도 넘치지 않는다', async ({ page }, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 960 })
    for (const route of ['/login', '/signup']) {
      await page.goto(route)
      await expect(page.getByRole('main').locator('[data-slot="card"]')).toBeVisible()
      await expect(page.getByLabel('아이디', { exact: true })).toBeVisible()
      await noOverflow(page)
      await page.screenshot({
        path: testInfo.outputPath(`fo-${route.slice(1)}-${width}.png`),
        fullPage: true
      })
    }
    await page.goto('/posts/browser-12')
    await expect(page.getByRole('region', { name: '게시글 내용' })).toBeVisible()
    await expect(page.getByRole('region', { name: '작성 정보' })).toBeVisible()
    await noOverflow(page)
    await page.screenshot({ path: testInfo.outputPath(`fo-detail-${width}.png`), fullPage: true })
  }
  const signup = await page.request.post('/api/auth/signup', {
    data: { username: 'design-member', password: 'design-test-password', displayName: '화면 검증' }
  })
  expect(signup.status()).toBe(201)
  const created = await page.request.post('/api/posts', {
    data: { title: '긴제목'.repeat(30), content: '공백없는본문'.repeat(700) }
  })
  expect(created.status()).toBe(201)
  const longPost = await created.json()
  await page.goto(`/posts/${longPost.id}`)
  await noOverflow(page)
  await expect(page.getByRole('button', { name: '수정', exact: true })).toBeVisible()
  expect((await page.request.delete(`/api/posts/${longPost.id}`)).status()).toBe(204)
  expect(errors).toEqual([])
})

test('BO 분할 로그인·관리자 shell·상세 카드·모바일 메뉴와 404를 제공한다', async ({
  page
}, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (/hydration|nativeButton|requires an adapter/i.test(message.text()))
      errors.push(message.text())
  })
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/admin/login')
  await expect(page.getByRole('complementary', { name: '관리자 로그인 안내' })).toBeVisible()
  await page.getByLabel('관리자 아이디').fill('wrong-admin')
  await page.getByLabel('비밀번호').fill('wrong-password')
  await page.getByRole('button', { name: '로그인', exact: true }).click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText('아이디 또는 비밀번호')
  await page.screenshot({ path: testInfo.outputPath('bo-login-desktop.png'), fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.getByRole('complementary', { name: '관리자 로그인 안내' })).toBeHidden()
  await noOverflow(page)
  await page.screenshot({ path: testInfo.outputPath('bo-login-mobile.png'), fullPage: true })
  await page.getByLabel('관리자 아이디').fill('admin')
  await page.getByLabel('비밀번호').fill('browser-test-password')
  await page.getByRole('button', { name: '로그인', exact: true }).click()
  await page.getByRole('button', { name: '메뉴 열기' }).click()
  await expect(page.getByRole('navigation', { name: '관리자 메뉴' })).toBeVisible()
  await page.getByRole('button', { name: '메뉴 닫기' }).click()
  expect(
    (await page.getByRole('columnheader', { name: '제목' }).boundingBox())?.width
  ).toBeGreaterThan(200)
  await noOverflow(page)
  await page.screenshot({ path: testInfo.outputPath('bo-list-mobile.png'), fullPage: true })
  await page.getByRole('link', { name: '검증 게시글 12', exact: true }).click()
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 1000 })
    await expect(page.getByRole('region', { name: '게시글 내용' })).toBeVisible()
    await expect(page.getByRole('region', { name: '게시글 운영' })).toBeVisible()
    await expect(page.getByRole('region', { name: '운영 기록' })).toBeVisible()
    await noOverflow(page)
    await page.screenshot({ path: testInfo.outputPath(`bo-detail-${width}.png`), fullPage: true })
  }
  expect((await page.goto('/admin/posts/not-found'))?.status()).toBe(404)
  await expect(page.getByRole('link', { name: '관리자 목록', exact: true })).toHaveAttribute(
    'href',
    '/admin'
  )
  await page.screenshot({ path: testInfo.outputPath('bo-404.png'), fullPage: true })
  expect(errors).toEqual([])
})
