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
  baseURL: async ({ testServer }, use) => {
    await use(testServer.address)
  }
})

async function login(page: Page) {
  await page.goto('/admin/login')
  await page.getByLabel('관리자 아이디').fill('admin')
  await page.getByLabel('비밀번호').fill('browser-test-password')
  await page.getByRole('button', { name: '로그인', exact: true }).click()
  await expect(page.getByRole('heading', { name: '관리자 게시글 목록' })).toBeVisible()
}

test('hydration·nuqs·prefetch·뒤로 가기·새로고침·로그아웃', async ({ page }) => {
  const errors: string[] = []
  const apiRequests: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === '/api/admin/posts') apiRequests.push(request.url())
  })
  await login(page)
  await page.getByLabel('제목 검색').focus()
  expect(apiRequests).toHaveLength(0)
  const nextPage = page.getByRole('link', { name: '다음 페이지', exact: true })
  await expect(nextPage).not.toHaveAttribute('type', 'button')
  const prefetched = page.waitForResponse(
    (response) => response.url().includes('/api/admin/posts?page=2') && response.ok()
  )
  await nextPage.hover()
  await prefetched
  const count = apiRequests.length
  await nextPage.click()
  await expect(page).toHaveURL(/page=2/)
  await expect(page.getByRole('link', { name: '검증 게시글 07', exact: true })).toBeVisible()
  // 명시적 이동은 prefetch 캐시를 표시하면서 최신 서버 결과도 재검증합니다.
  await expect.poll(() => apiRequests.length).toBe(count + 1)
  await page.goBack()
  await expect(page.getByRole('link', { name: '검증 게시글 12', exact: true })).toBeVisible()
  await page.getByLabel('제목 검색').fill('게시글 01')
  await page.getByRole('button', { name: '검색', exact: true }).click()
  await expect(page.getByRole('link', { name: '검증 게시글 01', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: '검증 게시글 12', exact: true })).toHaveCount(0)
  await page.reload()
  await expect(page.getByLabel('제목 검색')).toHaveValue('게시글 01')
  await expect(page.getByRole('link', { name: '검증 게시글 01', exact: true })).toBeVisible()
  await page.getByRole('link', { name: '초기화' }).click()
  await page.getByRole('button', { name: '제목', exact: true }).click()
  await expect(page).toHaveURL(/sort=title&order=asc/)
  await page.getByRole('combobox', { name: '작성자' }).click()
  await page.getByRole('option', { name: '지정됨', exact: true }).click()
  await page.getByRole('button', { name: '검색', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('6개')
  await page.getByRole('button', { name: '로그아웃' }).click()
  await expect(page).toHaveURL(/\/admin\/login$/)
  await page.goBack()
  await expect(page.getByRole('heading', { name: '관리자 게시글 목록' })).toHaveCount(0)
  expect(errors).toEqual([])
})

test('관리자 조회 실패 재시도와 인증 만료 시 캐시 내용 숨김', async ({ page }) => {
  await login(page)
  await page.route('**/api/admin/posts*', (route) =>
    route.fulfill({ status: 503, json: { error: 'temporary' } })
  )
  await page.getByLabel('제목 검색').fill('실패')
  await page.getByRole('button', { name: '검색', exact: true }).click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    '목록을 갱신하지 못했습니다'
  )
  await page.unroute('**/api/admin/posts*')
  await page.getByRole('button', { name: '다시 시도' }).click()
  await expect(page.getByRole('status')).toContainText('검색 결과가 없습니다')
  await page.context().clearCookies()
  await page.getByLabel('제목 검색').fill('검증')
  await page.getByRole('button', { name: '검색', exact: true }).click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText('관리자 인증을 다시 확인')
  await expect(page.getByRole('table')).toHaveCount(0)
  await expect(page.getByRole('search')).toHaveCount(0)
  // 인증 실패는 URL이 예전 캐시 조건으로 돌아가도 새 인증 전까지 화면을 다시 열지 않습니다.
  await page.goBack()
  await page.goBack()
  await expect(page).toHaveURL(/\/admin$/)
  await expect(page.getByRole('link', { name: '관리자 로그인', exact: true })).toBeVisible()
  await expect(page.getByRole('search')).toHaveCount(0)
  await expect(page.getByRole('table')).toHaveCount(0)
})

test('서버 오류 경계의 재조회와 스트리밍 로딩', async ({ page, testServer }) => {
  await login(page)
  try {
    testServer.setFailure(true)
    await page.reload()
    await expect(page.getByRole('heading', { name: '화면을 불러오지 못했습니다' })).toBeVisible()
    testServer.setFailure(false)
    await page.getByRole('button', { name: '다시 시도' }).click()
    await expect(page.getByRole('heading', { name: '관리자 게시글 목록' })).toBeVisible()
    testServer.setDelay(1200)
    await page.goto('/', { waitUntil: 'commit' })
    await expect(page.getByRole('status')).toContainText('게시글을 불러오는 중')
    await expect(page.getByRole('heading', { name: '게시판', exact: true })).toBeVisible()
  } finally {
    testServer.setFailure(false)
    testServer.setDelay(0)
  }
})

test('FO 상세 prefetch·모바일 관리자 화면·영역별 404', async ({ page }) => {
  await page.goto('/')
  const detail = page.getByRole('link', { name: '검증 게시글 12', exact: true })
  const prefetch = page.waitForRequest(
    (request) => request.url().includes('/posts/browser-12') && request.url().includes('_rsc')
  )
  await detail.hover()
  await prefetch
  await detail.click()
  await expect(page.getByRole('heading', { name: '검증 게시글 12' })).toBeVisible()
  expect((await page.goto('/posts/does-not-exist'))?.status()).toBe(404)
  await expect(page.getByRole('link', { name: '목록으로' })).toHaveAttribute('href', '/')
  await login(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.getByLabel('제목 검색')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true
  )
  expect((await page.goto('/admin/posts/does-not-exist'))?.status()).toBe(404)
  await expect(page.getByRole('link', { name: '관리자 목록' })).toHaveAttribute('href', '/admin')
  expect((await page.goto('/admin/없는주소'))?.status()).toBe(404)
  await expect(page.getByRole('link', { name: '관리자 목록' })).toHaveAttribute('href', '/admin')
})

test('FO 회원가입·지연 로딩 폼·저장 실패 복구·수정·로그인·삭제', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/signup')
  await page.getByLabel('아이디', { exact: true }).fill('browser-member')
  await page.getByLabel('비밀번호', { exact: true }).fill('browser-member-password')
  await page.getByLabel('표시 이름').fill('브라우저 회원')
  await page.getByRole('button', { name: '회원가입', exact: true }).click()
  await expect(page.getByRole('heading', { name: '게시판', exact: true })).toBeVisible()
  await expect(page.getByText('브라우저 회원님')).toBeVisible()
  await page.getByRole('button', { name: '글쓰기', exact: true }).click()
  const editor = page.getByRole('dialog')
  await expect(editor.getByRole('heading', { name: '글쓰기' })).toBeVisible()
  await editor.getByRole('button', { name: '저장', exact: true }).click()
  await expect(editor.getByLabel('제목', { exact: true })).toHaveAttribute('aria-invalid', 'true')
  const errorId = await editor.getByLabel('제목', { exact: true }).getAttribute('aria-describedby')
  expect(errorId).toBeTruthy()
  await expect(editor.locator(`[id="${errorId}"]`)).toContainText('제목을 입력해 주세요')
  await editor.getByLabel('제목', { exact: true }).fill('브라우저 작성 글')
  await editor.getByLabel('본문', { exact: true }).fill('저장 실패에도 유지할 본문')
  await page.route('**/api/posts', (route) =>
    route.fulfill({ status: 503, json: { error: '저장 재시도 안내' } })
  )
  await editor.getByRole('button', { name: '저장', exact: true }).click()
  await expect(editor.getByRole('alert')).toContainText('저장 재시도 안내')
  await expect(editor.getByLabel('본문', { exact: true })).toHaveValue('저장 실패에도 유지할 본문')
  await page.unroute('**/api/posts')
  let submitted = 0
  let releaseSave: (() => void) | undefined
  await page.route('**/api/posts', async (route) => {
    submitted++
    await new Promise<void>((resolve) => {
      releaseSave = resolve
    })
    await route.continue()
  })
  await editor.locator('form').evaluate((form: HTMLFormElement) => {
    form.requestSubmit()
    form.requestSubmit()
  })
  await expect.poll(() => submitted).toBe(1)
  await expect(editor.getByRole('button', { name: '저장', exact: true })).toBeDisabled()
  await page.keyboard.press('Escape')
  await expect(editor).toBeVisible()
  releaseSave?.()
  await expect(editor).toHaveCount(0)
  expect(submitted).toBe(1)
  await page.unroute('**/api/posts')
  await page.getByRole('link', { name: '브라우저 작성 글', exact: true }).click()
  await expect(page.getByRole('heading', { name: '브라우저 작성 글' })).toBeVisible()
  const detailUrl = page.url()
  await page.getByRole('button', { name: '수정', exact: true }).click()
  await expect(editor.getByRole('heading', { name: '게시글 수정' })).toBeVisible()
  await editor.getByLabel('제목', { exact: true }).fill('브라우저 수정 글')
  await editor.getByRole('button', { name: '저장', exact: true }).click()
  await expect(page.getByRole('heading', { name: '브라우저 수정 글' })).toBeVisible()
  await page.goto('/')
  await page.getByRole('button', { name: '로그아웃', exact: true }).click()
  await expect(page.getByRole('link', { name: '로그인', exact: true })).toBeVisible()
  await page.goto(detailUrl)
  await expect(page.getByRole('button', { name: '수정', exact: true })).toHaveCount(0)
  await page.goto('/login')
  await page.getByLabel('아이디', { exact: true }).fill('browser-member')
  await page.getByLabel('비밀번호', { exact: true }).fill('browser-member-password')
  await page.getByRole('button', { name: '로그인', exact: true }).click()
  await expect(page.getByText('브라우저 회원님')).toBeVisible()
  await page.goto(detailUrl)
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: '삭제', exact: true }).click()
  await expect(page.getByRole('heading', { name: '게시판', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: '브라우저 수정 글' })).toHaveCount(0)
  expect((await page.goto(detailUrl))?.status()).toBe(404)
  expect(errors).toEqual([])
})

test('같은 전체 조건으로 검색해도 서버의 최신 목록을 다시 읽는다', async ({ page }) => {
  await login(page)
  await page.route('**/api/admin/posts*', async (route) => {
    const response = await route.fetch()
    const data = await response.json()
    data.rows[0].title = '서버에서 갱신된 전체 목록'
    await route.fulfill({ response, json: data })
  })
  await page.getByRole('button', { name: '검색', exact: true }).click()
  await expect(
    page.getByRole('link', { name: '서버에서 갱신된 전체 목록', exact: true })
  ).toBeVisible()
})

test('전체 목록의 이미 방문한 페이지도 다시 클릭하면 최신 목록을 읽는다', async ({ page }) => {
  await login(page)
  await page.getByRole('link', { name: '다음 페이지', exact: true }).click()
  await expect(page.getByRole('link', { name: '검증 게시글 07', exact: true })).toBeVisible()
  await page.route('**/api/admin/posts*', async (route) => {
    const response = await route.fetch()
    const data = await response.json()
    if (data.page === 1) data.rows[0].title = '첫 페이지 최신 게시글'
    await route.fulfill({ response, json: data })
  })
  await page.getByRole('link', { name: '이전 페이지', exact: true }).click()
  await expect(page.getByRole('link', { name: '첫 페이지 최신 게시글', exact: true })).toBeVisible()
})

test('관리자 검색은 클라이언트 준비 전 비활성화하고 준비 후 활성화한다', async ({ page }) => {
  await login(page)
  await page.route('**/_next/static/**', (route) => route.abort())
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('button', { name: '검색', exact: true })).toBeDisabled()
  await page.unroute('**/_next/static/**')
  await page.reload()
  await expect(page.getByRole('button', { name: '검색', exact: true })).toBeEnabled()
})

test('운영 저장 중 인증이 만료되면 공통 경계가 상세 내용과 폼을 숨긴다', async ({ page }) => {
  await login(page)
  await page.getByRole('link', { name: '검증 게시글 12', exact: true }).click()
  await expect(page.getByRole('heading', { name: '게시글 상세', exact: true })).toBeVisible()
  await page.context().clearCookies()
  await page.getByLabel('처리 사유').fill('인증 만료 검사')
  await page.getByRole('button', { name: '숨김', exact: true }).click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText('관리자 인증을 다시 확인')
  await expect(page.locator('#post-content')).toHaveCount(0)
  await expect(page.getByLabel('처리 사유')).toHaveCount(0)
  await expect(page.getByRole('link', { name: '관리자 로그인', exact: true })).toBeVisible()
})
