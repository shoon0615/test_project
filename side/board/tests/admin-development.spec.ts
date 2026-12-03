import { test, expect } from '@playwright/test'
import { startTestServer } from './test-server.mjs'

test('개발 모드에서 관리자 hydration과 링크 탐색이 오류 없이 동작한다', async ({ page }) => {
  test.setTimeout(180_000)
  const server = await startTestServer({
    development: true,
    bundler: process.env.BOARD_TEST_BUNDLER ?? 'turbopack'
  })
  const warnings: string[] = []
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.text().includes('MUI:') && message.text().includes('nativeButton')) {
      warnings.push(message.text())
    }
    if (/hydration|nuqs requires an adapter/i.test(message.text())) errors.push(message.text())
  })
  try {
    await page.goto(`${server.address}/admin/login`)
    await page.getByLabel('관리자 아이디').fill('admin')
    await page.getByLabel('비밀번호').fill('browser-test-password')
    await page.getByRole('button', { name: '로그인', exact: true }).click()
    await expect(page.getByRole('heading', { name: '관리자 게시글 목록' })).toBeVisible({
      timeout: 60_000
    })
    await page.reload()
    await expect(page.getByRole('heading', { name: '관리자 게시글 목록' })).toBeVisible()
    const nextPage = page.getByRole('link', { name: '다음 페이지', exact: true })
    await expect(nextPage).not.toHaveAttribute('type', 'button')
    const nextResult = page.waitForResponse(
      (response) => {
        const url = new URL(response.url())
        return url.pathname === '/api/admin/posts' && url.searchParams.get('page') === '2'
      },
      { timeout: 60_000 }
    )
    await nextPage.focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/page=2/)
    expect((await nextResult).status()).toBe(200)
    await expect(page.getByRole('link', { name: '검증 게시글 07', exact: true })).toBeVisible()
    await page.getByLabel('제목 검색').fill('게시글')
    await page.getByRole('button', { name: '검색', exact: true }).click()
    await expect(page).toHaveURL(/q=/)
    const reset = page.getByRole('link', { name: '초기화', exact: true })
    await expect(reset).not.toHaveAttribute('type', 'button')
    await reset.click()
    await expect(page).toHaveURL(/\/admin$/)
    await page.getByRole('button', { name: '제목', exact: true }).click()
    await expect(page).toHaveURL(/sort=title&order=asc/)
    await page.reload()
    await expect(page.getByRole('heading', { name: '관리자 게시글 목록' })).toBeVisible()
    expect(warnings).toEqual([])
    expect(errors).toEqual([])
  } finally {
    await server.close()
  }
})
