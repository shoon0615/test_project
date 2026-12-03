import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
import { startTestServer } from './test-server.mjs'
import { createDatabase } from '../src/common/server/database'

test(
  '브라우저 → Next API → Prisma → PostgreSQL에서 가입·로그인·작성·운영·삭제한다',
  { timeout: 90000 },
  async () => {
    const url = process.env.TEST_DATABASE_URL
    if (
      !url ||
      !['localhost', '127.0.0.1'].includes(new URL(url).hostname) ||
      new URL(url).pathname !== '/board_test'
    )
      throw new Error('전용 로컬 DB가 필요합니다.')
    const db = createDatabase(url)
    const server = await startTestServer({ databaseUrl: url })
    const browser = await chromium.launch({ headless: true })
    const context = await browser.newContext({ baseURL: server.address })
    const page = await context.newPage()
    const username = 'http-db-member'
    let postId: string | undefined
    try {
      await page.goto('/signup')
      await page.getByLabel('아이디', { exact: true }).fill(username)
      await page.getByLabel('비밀번호', { exact: true }).fill('database-member-password')
      await page.getByLabel('표시 이름').fill('DB 회원')
      const signupResponse = page.waitForResponse((response) =>
        response.url().endsWith('/api/auth/signup')
      )
      await page.getByRole('button', { name: '회원가입', exact: true }).click()
      const signup = await signupResponse
      assert.equal(signup.status(), 201, 'DB 회원가입 API 상태')
      await expect(page.getByText('DB 회원님')).toBeVisible()
      await page.getByRole('button', { name: '글쓰기', exact: true }).click()
      const editor = page.getByRole('dialog')
      await editor.getByLabel('제목', { exact: true }).fill('DB 브라우저 작성')
      await editor.getByLabel('본문', { exact: true }).fill('실제 PostgreSQL 본문')
      await editor.getByRole('button', { name: '저장', exact: true }).click()
      await page.getByRole('link', { name: 'DB 브라우저 작성', exact: true }).click()
      await expect(page.getByRole('heading', { name: 'DB 브라우저 작성' })).toBeVisible()
      postId = page.url().split('/').at(-1)!
      const row = await db.post.findUniqueOrThrow({ where: { id: postId } })
      assert.equal(row.content, '실제 PostgreSQL 본문')
      await page.getByRole('button', { name: '수정', exact: true }).click()
      await editor.getByLabel('제목', { exact: true }).fill('DB 수정 완료')
      await editor.getByRole('button', { name: '저장', exact: true }).click()
      await expect(page.getByRole('heading', { name: 'DB 수정 완료' })).toBeVisible()
      const secondServer = await startTestServer({ databaseUrl: url })
      try {
        const cookies = await context.cookies()
        const response = await fetch(secondServer.address + '/api/posts', {
          headers: { cookie: cookies.map((c) => c.name + '=' + c.value).join('; ') }
        })
        assert.equal(response.status, 200)
        // 세션을 별도 서버가 실제 인식하는지 작성 API로 확인한다.
        const created = await fetch(secondServer.address + '/api/posts', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            cookie: cookies.map((c) => c.name + '=' + c.value).join('; ')
          },
          body: JSON.stringify({ title: '두 서버 세션', content: '공유 DB' })
        })
        assert.equal(created.status, 201)
        const extra = await created.json()
        await db.post.delete({ where: { id: extra.id } })
      } finally {
        await secondServer.close()
      }
      await page.goto('/admin/login')
      await page.getByLabel('관리자 아이디').fill('admin')
      await page.getByLabel('비밀번호').fill('browser-test-password')
      await page.getByRole('button', { name: '로그인', exact: true }).click()
      await expect(page.getByRole('heading', { name: '관리자 게시글 목록' })).toBeVisible()
      const endpoint = `/api/admin/posts/${postId}/moderation`
      const hidden = await page.request.post(endpoint, {
        data: { visibility: 'hidden', revision: 0, reason: 'DB 검증' }
      })
      assert.equal(hidden.status(), 200)
      assert.equal((await page.request.get(`/api/posts/${postId}`)).status(), 404)
      assert.equal(
        (
          await page.request.post(endpoint, {
            data: { visibility: 'public', revision: 1, reason: '복구' }
          })
        ).status(),
        200
      )
      await page.goto('/')
      await page.getByRole('button', { name: '로그아웃', exact: true }).click()
      assert.equal(
        (
          await page.request.post('/api/posts', { data: { title: '거부', content: '거부' } })
        ).status(),
        401
      )
      await page.goto('/login')
      await page.getByLabel('아이디', { exact: true }).fill(username)
      await page.getByLabel('비밀번호', { exact: true }).fill('database-member-password')
      await page.getByRole('button', { name: '로그인', exact: true }).click()
      await expect(page.getByText('DB 회원님')).toBeVisible()
      assert.equal((await page.request.delete(`/api/posts/${postId}`)).status(), 204)
      assert.equal(await db.post.findUnique({ where: { id: postId } }), null)
      assert.equal(await db.moderationEvent.count({ where: { targetPostId: postId } }), 2)
    } finally {
      await browser.close()
      await server.close()
      if (postId) {
        await db.post.deleteMany({ where: { id: postId } })
        await db.moderationEvent.deleteMany({ where: { targetPostId: postId } })
      }
      const member = await db.member.findUnique({ where: { username } })
      if (member) {
        await db.post.deleteMany({ where: { authorId: member.id } })
        await db.member.delete({ where: { id: member.id } })
      }
      await db.$disconnect()
    }
  }
)
