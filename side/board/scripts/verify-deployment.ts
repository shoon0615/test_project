import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { config } from 'dotenv'
import { chromium, expect } from '@playwright/test'
import { createDatabase } from '../src/common/server/database'

config({ path: ['.env.local', '.env'], quiet: true })
// 운영에 임시 데이터를 만들므로 대상을 명시해야 하며, 이 게시판 주소만 허용합니다.
if (process.argv[2] !== 'https://side-board.vercel.app')
  throw new Error('확인할 운영 주소 https://side-board.vercel.app 를 명시해 주세요.')
if (!process.env.DATABASE_URL) throw new Error('정리할 DB의 DATABASE_URL이 필요합니다.')
const db = createDatabase(process.env.DATABASE_URL)
const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({ baseURL: process.argv[2] })
const page = await context.newPage()
const marker = 'v10-' + randomBytes(6).toString('hex')
const password = randomBytes(24).toString('hex')
const created: { id: string; username: string }[] = []
const postIds: string[] = []
let adminVerified = false
let stage = 'signup'
try {
  await page.goto('/signup')
  await page.getByLabel('아이디', { exact: true }).fill(marker)
  await page.getByLabel('비밀번호', { exact: true }).fill(password)
  await page.getByLabel('표시 이름').fill(marker)
  const signup = page.waitForResponse((r) => r.url().endsWith('/api/auth/signup'))
  await page.getByRole('button', { name: '회원가입', exact: true }).click()
  const response = await signup
  assert.equal(response.status(), 201)
  const member = await response.json()
  created.push({ id: member.id, username: marker })
  // 로컬 DB가 운영 앱과 같은지 확인한 뒤에만 정리 쿼리를 허용합니다.
  assert.ok(await db.member.findUnique({ where: { id: member.id, username: marker } }))
  stage = 'member session UI'
  await expect(page.getByText(marker + '님')).toBeVisible()
  stage = 'create post'
  await page.getByRole('button', { name: '글쓰기', exact: true }).click()
  const editor = page.getByRole('dialog')
  await editor.getByLabel('제목', { exact: true }).fill(marker)
  await editor.getByLabel('본문', { exact: true }).fill('운영 연결 검증용 임시 글')
  const saved = page.waitForResponse(
    (r) => r.url().endsWith('/api/posts') && r.request().method() === 'POST'
  )
  await editor.getByRole('button', { name: '저장', exact: true }).click()
  const saveResponse = await saved
  assert.equal(saveResponse.status(), 201)
  const post = await saveResponse.json()
  postIds.push(post.id)
  stage = 'post detail'
  await page.goto('/posts/' + post.id)
  await expect(page.getByRole('heading', { name: marker, exact: true })).toBeVisible()
  stage = 'edit post'
  await page.getByRole('button', { name: '수정', exact: true }).click()
  await editor.getByLabel('제목', { exact: true }).fill(marker + '-edited')
  await editor.getByRole('button', { name: '저장', exact: true }).click()
  await expect(page.getByRole('heading', { name: marker + '-edited', exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: marker + '-edited', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: '수정', exact: true })).toBeVisible()
  assert.equal(
    (await db.post.findUniqueOrThrow({ where: { id: post.id } })).title,
    marker + '-edited'
  )

  stage = 'ownership denial'
  const other = await browser.newContext({ baseURL: process.argv[2] })
  try {
    const signupOther = await other.request.post('/api/auth/signup', {
      data: { username: marker + '-b', password, displayName: '검증 보조' }
    })
    assert.equal(signupOther.status(), 201)
    const otherMember = await signupOther.json()
    created.push({ id: otherMember.id, username: marker + '-b' })
    assert.equal(
      (
        await other.request.put('/api/posts/' + post.id, {
          data: { title: '거부', content: '거부' }
        })
      ).status(),
      403
    )
    assert.equal((await other.request.delete('/api/posts/' + post.id)).status(), 403)
  } finally {
    await other.close()
  }
  console.log('PASS: 가입·작성·수정·새로고침·세션 유지·타인 변경 차단')

  if (process.env.BOARD_ADMIN_USER && process.env.BOARD_ADMIN_PASSWORD) {
    stage = 'admin login and moderation'
    await page.goto('/admin/login')
    await page.getByLabel('관리자 아이디').fill(process.env.BOARD_ADMIN_USER)
    await page.getByLabel('비밀번호').fill(process.env.BOARD_ADMIN_PASSWORD)
    await page.getByRole('button', { name: '로그인', exact: true }).click()
    await expect(page.getByRole('heading', { name: '관리자 게시글 목록' })).toBeVisible()
    const filtered = await page.request.get('/api/admin/posts?q=' + marker + '&page=999')
    assert.equal(filtered.status(), 200)
    const list = await filtered.json()
    assert.equal(list.total, 1)
    assert.equal(list.page, 1)
    const endpoint = `/api/admin/posts/${post.id}/moderation`
    const row = await db.post.findUniqueOrThrow({ where: { id: post.id } })
    assert.equal(
      (
        await page.request.post(endpoint, {
          data: { visibility: 'hidden', revision: row.revision, reason: marker }
        })
      ).status(),
      200
    )
    assert.equal((await page.request.get('/api/posts/' + post.id)).status(), 404)
    assert.equal(
      (
        await page.request.post(endpoint, {
          data: { visibility: 'public', revision: row.revision + 1, reason: marker }
        })
      ).status(),
      200
    )
    assert.equal((await page.request.get('/api/posts/' + post.id)).status(), 200)
    await page.request.post('/api/admin/session', { form: { action: 'logout' }, maxRedirects: 0 })
    assert.equal((await page.request.get('/api/admin/posts')).status(), 401)
    adminVerified = true
    console.log('PASS: 관리자 로그인·검색·페이지 보정·숨김·복구·로그아웃')
  }
  await page.goto('/')
  await page.getByRole('button', { name: '로그아웃', exact: true }).click()
  assert.equal(
    (await page.request.post('/api/posts', { data: { title: marker, content: marker } })).status(),
    401
  )
  await page.goto('/login')
  await page.getByLabel('아이디', { exact: true }).fill(marker)
  await page.getByLabel('비밀번호', { exact: true }).fill(password)
  await page.getByRole('button', { name: '로그인', exact: true }).click()
  await expect(page.getByText(marker + '님')).toBeVisible()
  assert.equal((await page.request.delete('/api/posts/' + post.id)).status(), 204)
  assert.equal((await page.request.get('/api/posts/' + post.id)).status(), 404)
  console.log('PASS: 로그아웃·재로그인·삭제')
  console.log(
    adminVerified
      ? 'PASS: 운영 전체 검증 완료'
      : 'PENDING: 관리자 자격 증명 미설정으로 관리자 흐름 미검증'
  )
} catch (error) {
  if (error instanceof Error) {
    let message = error.message
      .replaceAll(password, '[password]')
      .replaceAll(marker, '[marker]')
      .replace(/postgres(?:ql)?:\/\/[^\s]+/g, '[DB URL]')
    for (const value of [process.env.BOARD_ADMIN_USER, process.env.BOARD_ADMIN_PASSWORD])
      if (value) message = message.replaceAll(value, '[credential]')
    console.error(message.slice(0, 2000))
  }
  console.error(
    'FAIL stage=' +
      stage +
      ': 운영 흐름 검증 실패. 계정·쿠키·비밀번호·게시글 내용은 출력하지 않습니다.'
  )
  process.exitCode = 1
} finally {
  await browser.close()
  // 이번 실행의 무작위 계정 ID와 이름이 모두 일치하는 데이터만 정리합니다.
  for (const member of created) {
    const row = await db.member.findUnique({ where: member })
    if (!row) continue
    const posts = await db.post.findMany({ where: { authorId: row.id }, select: { id: true } })
    postIds.push(...posts.map((p) => p.id))
    await db.post.deleteMany({ where: { authorId: row.id } })
    await db.member.deleteMany({ where: member })
  }
  await db.moderationEvent.deleteMany({ where: { targetPostId: { in: postIds }, reason: marker } })
  await db.$disconnect()
  console.log('검증 전용 데이터 정리 완료')
}
