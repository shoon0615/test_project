import assert from 'node:assert/strict'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import jsonServer from 'json-server'
import { startTestServer } from './tests/test-server.mjs'

test('상태 API와 회원·관리자 인증 제한이 실제 HTTP 응답으로 적용된다', { timeout: 30000 }, async () => {
  const server = await startTestServer()
  try {
    const health = await fetch(server.address + '/api/health')
    assert.equal(health.status, 200)
    assert.equal(health.headers.get('cache-control'), 'no-store')
    assert.deepEqual(await health.json(), { status: 'ok' })
    for (let i = 0; i < 11; i++) {
      const response = await fetch(server.address + '/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'rate-member', password: 'invalid-test-password' })
      })
      assert.equal(response.status, i < 10 ? 401 : 429)
      if (i === 10) assert.ok(Number(response.headers.get('retry-after')) > 0)
    }
    for (let i = 0; i < 11; i++) {
      const response = await fetch(server.address + '/api/admin/session', {
        method: 'POST', redirect: 'manual',
        body: new URLSearchParams({ username: 'rate-admin', password: 'invalid-test-password' })
      })
      assert.equal(response.status, i < 10 ? 303 : 429)
      if (i === 10) assert.equal(response.headers.get('cache-control'), 'no-store')
    }
  } finally { await server.close() }
})

test('Next.js 게시판 화면과 게시글 CRUD', { timeout: 20_000 }, async (t) => {
  const tempDir = await mkdtemp(join(tmpdir(), 'board-json-server-'))
  const dbFile = join(tempDir, 'db.json')
  await writeFile(dbFile, '{"posts":[]}')
  const adminPassword = 'admin-test-password'
  async function startStorage(port) {
    const app = jsonServer.create()
    app.use(jsonServer.bodyParser)
    app.use(jsonServer.router(dbFile))
    const storage = app.listen(port, '127.0.0.1')
    await once(storage, 'listening')
    return storage
  }
  let storage = await startStorage(0)
  const { port } = storage.address()
  const stopStorage = () => new Promise((resolve, reject) => {
    storage.close((error) => error ? reject(error) : resolve())
  })
  t.after(async () => {
    if (storage.listening) await stopStorage()
    await rm(tempDir, { recursive: true, force: true })
  })

  const storageUrl = `http://127.0.0.1:${port}`
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '0'], {
    cwd: new URL('.', import.meta.url),
    env: { ...process.env, BOARD_STORAGE: 'json', NEXT_TELEMETRY_DISABLED: '1', JSON_SERVER_URL: storageUrl, BOARD_AUTH_DIR: join(tempDir, 'auth'), BOARD_ADMIN_AUTH_DIR: join(tempDir, 'admin-auth'), BOARD_ADMIN_USER: 'admin', BOARD_ADMIN_PASSWORD: adminPassword },
  })
  t.after(() => server.kill())
  server.stderr.pipe(process.stderr)
  const output = createInterface({ input: server.stdout })
  const address = await Promise.race([
    (async () => {
      for await (const line of output) {
        const url = line.match(/Local:\s+(http:\/\/[^\s]+)/)?.[1]
        if (url) return url
      }
      assert.fail('Next.js 서버의 시작 주소를 확인하지 못했습니다.')
    })(),
    once(server, 'exit').then(([code]) => assert.fail(`서버 종료 (${code})`)),
  ])
  const root = await fetch(address)
  assert.equal(root.status, 200)
  assert.match(await root.text(), /<h1>게시판<\/h1>/)

  const api = address + '/api/posts'
  const write = (url, method, body, cookie = '') => fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(cookie && { Cookie: cookie }),
      // 저장소 재시작 전에 테스트가 직접 연 HTTP 연결을 남기지 않는다.
      ...(url.startsWith(storageUrl + '/') && { Connection: 'close' }),
    },
    body: JSON.stringify(body),
  })
  assert.deepEqual(await (await fetch(api)).json(), [])
  const invalidAdminLogin = await fetch(address + '/api/admin/session', { method: 'POST', body: new URLSearchParams({ username: 'admin', password: 'wrong' }), redirect: 'manual' })
  assert.equal(invalidAdminLogin.headers.get('location'), '/admin/login?error=1')
  assert.equal(invalidAdminLogin.headers.get('set-cookie'), null)
  const adminLogin = await fetch(address + '/api/admin/session', { method: 'POST', body: new URLSearchParams({ username: 'admin', password: adminPassword }), redirect: 'manual' })
  assert.equal(adminLogin.status, 303)
  assert.equal(adminLogin.headers.get('location'), '/admin')
  const adminCookie = adminLogin.headers.get('set-cookie').split(';')[0]

  await t.test('관리자 게시글 목록과 검색·페이징', async () => {
    const admin = address + '/admin'
    const adminFetch = (url) => fetch(url, { headers: { Cookie: adminCookie } })
    assert.equal((await fetch(admin, { redirect: 'manual' })).status, 307)
    assert.equal((await fetch(admin + '/posts/missing', { redirect: 'manual' })).status, 307)
    assert.equal((await fetch(address + '/api/admin/posts')).status, 401)
    const empty = await adminFetch(admin)
    assert.equal(empty.status, 200)
    assert.match(await empty.text(), /게시글이 없습니다/)

    const fixtures = Array.from({ length: 6 }, (_, index) => ({
      id: `preview-${index + 1}`,
      title: `관리 예제 ${index + 1}`,
      content: '본문',
      createdAt: new Date(Date.UTC(2026, 0, index + 1)).toISOString(),
      ...(index === 5 && { authorName: '게시판 회원' }),
    }))
    for (const post of [...fixtures].reverse()) {
      assert.equal((await write(storageUrl + '/posts', 'POST', post)).status, 201)
    }
    const filtered = await (await adminFetch(address + '/api/admin/posts?author=assigned&sort=title&order=asc')).json()
    assert.equal(filtered.total, 1)
    assert.equal(filtered.rows[0].title, '관리 예제 6')
    const sorted = await (await adminFetch(address + '/api/admin/posts?author=unassigned&sort=title&order=asc')).json()
    assert.equal(sorted.total, 5)
    assert.deepEqual(sorted.rows.map((row) => row.title), ['관리 예제 1', '관리 예제 2', '관리 예제 3', '관리 예제 4', '관리 예제 5'])
    const secondPage = await (await adminFetch(address + '/api/admin/posts?sort=title&order=asc&page=2')).json()
    assert.equal(secondPage.rows[0].title, '관리 예제 6')
    const fallback = await (await adminFetch(address + '/api/admin/posts?sort=wrong&order=wrong&page=wrong')).json()
    assert.equal(fallback.page, 1)
    assert.equal(fallback.rows[0].title, '관리 예제 6')
    const firstPage = await (await adminFetch(admin + '?q=관리')).text()
    assert.match(firstPage, /관리자 게시글 목록/)
    assert.match(firstPage, /게시판 회원/)
    assert.match(firstPage, /작성자 미지정/)
    assert.match(firstPage, /href="\/admin\/posts\/preview-6"/)
    const detail = await adminFetch(admin + '/posts/preview-6')
    assert.equal(detail.status, 200)
    const detailHtml = await detail.text()
    assert.match(detailHtml, /관리 예제 6/)
    assert.match(detailHtml, /게시판 회원/)
    assert.match(detailHtml, /본문/)
    assert.match(detailHtml, /href="\/admin"/)
    assert.equal((await adminFetch(admin + '/posts/없는글')).status, 404)
    assert.ok(firstPage.indexOf('관리 예제 6') < firstPage.indexOf('관리 예제 2'))
    assert.doesNotMatch(firstPage, /관리 예제 1/)
    assert.match(firstPage, /aria-label="다음 페이지"/)
    assert.match(firstPage, /aria-label="첫 페이지"/)
    assert.match(firstPage, /aria-label="마지막 페이지"/)
    assert.match(firstPage, /MuiPagination-root/)
    assert.match(firstPage, /href="[^"]*page=2"/)

    const lastPage = await (await adminFetch(admin + '?q=관리&page=99')).text()
    assert.match(lastPage, /관리 예제 1/)
    assert.doesNotMatch(lastPage, /관리 예제 6/)
    assert.match(lastPage, /2 \/ 2 페이지/)
    assert.match(await (await adminFetch(admin + '?q=없는제목')).text(), /검색 결과가 없습니다/)

    for (const post of fixtures) {
      assert.equal((await write(storageUrl + '/posts/' + post.id, 'DELETE')).status, 200)
    }
  })
  const adminLogout = await fetch(address + '/api/admin/session', { method: 'POST', body: new URLSearchParams({ action: 'logout' }), headers: { Cookie: adminCookie }, redirect: 'manual' })
  assert.equal(adminLogout.status, 303)
  assert.equal(adminLogout.headers.get('location'), '/admin/login')
  assert.equal((await fetch(address + '/api/admin/posts', { headers: { Cookie: adminCookie } })).status, 401)
  assert.equal((await write(api, 'POST', { title: '제목', content: '본문' })).status, 401)

  const password = 'long-test-password'
  const signup = address + '/api/auth/signup'
  const login = address + '/api/auth/login'
  assert.equal((await write(signup, 'POST', {})).status, 400)
  const sessionCookie = (response) => response.headers.get('set-cookie').split(';')[0]
  const registered = await write(signup, 'POST', { username: 'Alice', password, displayName: '앨리스' })
  assert.equal(registered.status, 201)
  assert.match(registered.headers.get('set-cookie'), /HttpOnly/i)
  assert.match(registered.headers.get('set-cookie'), /SameSite=Lax/i)
  assert.equal((await write(signup, 'POST', { username: 'alice', password, displayName: '중복' })).status, 409)
  assert.equal((await write(login, 'POST', { username: 'Alice', password: 'incorrect-password' })).status, 401)
  const signedIn = await write(login, 'POST', { username: 'ALICE', password })
  assert.equal(signedIn.status, 200)
  const alice = sessionCookie(signedIn)
  assert.equal((await fetch(address + '/admin', { headers: { Cookie: alice }, redirect: 'manual' })).status, 307)
  assert.equal((await fetch(address + '/admin/posts/preview-6', { headers: { Cookie: alice }, redirect: 'manual' })).status, 307)
  assert.equal((await fetch(address + '/api/admin/posts', { headers: { Cookie: alice } })).status, 401)
  const other = await write(signup, 'POST', { username: 'Bobby', password, displayName: '보비' })
  assert.equal(other.status, 201)
  const bob = sessionCookie(other)
  const signedOut = await write(address + '/api/auth/logout', 'POST', undefined, sessionCookie(registered))
  assert.equal(signedOut.status, 204)
  assert.equal((await write(api, 'POST', { title: '제목', content: '본문' }, sessionCookie(registered))).status, 401)

  assert.equal((await write(api, 'POST', { title: ' ', content: '본문' }, alice)).status, 400)
  assert.equal((await write(api, 'POST', { title: 123, content: '본문' }, alice)).status, 400)
  assert.equal((await write(api, 'POST', { title: '제목', content: '글'.repeat(5001) }, alice)).status, 400)
  assert.equal((await fetch(api, { method: 'POST', headers: { Cookie: alice }, body: '{' })).status, 400)

  const created = await write(api, 'POST', { title: ' 첫 글 ', content: ' 본문 ', authorId: 'spoofed' }, alice)
  assert.equal(created.status, 201)
  const post = await created.json()
  assert.equal(post.title, '첫 글')
  assert.equal(post.content, '본문')
  assert.equal(post.authorName, '앨리스')
  assert.notEqual(post.authorId, 'spoofed')
  const detail = api + '/' + post.id
  assert.equal((await write(detail, 'PUT', { title: '글'.repeat(101), content: '본문' }, alice)).status, 400)
  assert.equal((await write(detail, 'PUT', { title: '다른 회원 수정', content: '본문' }, bob)).status, 403)
  assert.equal((await write(detail, 'DELETE', undefined, bob)).status, 403)
  assert.equal((await write(detail, 'DELETE')).status, 401)
  assert.equal((await fetch(detail, {
    method: 'DELETE', headers: { Cookie: alice, Origin: 'https://other.example' },
  })).status, 403)
  assert.deepEqual(await (await fetch(detail)).json(), post)
  const pageUrl = address + '/posts/' + post.id
  const postPage = await fetch(pageUrl)
  assert.equal(postPage.status, 200)
  assert.match(await postPage.text(), /<h1>첫 글<\/h1>/)
  assert.match(await (await fetch(pageUrl, { headers: { Cookie: alice } })).text(), />수정<\/button>/)
  assert.doesNotMatch(await (await fetch(pageUrl, { headers: { Cookie: bob } })).text(), />수정<\/button>/)
  assert.match(await (await fetch(address)).text(), /첫 글/)

  const updated = await write(detail, 'PUT', { title: '수정', content: '새 본문', authorId: 'spoofed' }, alice)
  assert.equal(updated.status, 200)
  const edited = await updated.json()
  assert.deepEqual(edited, { ...post, title: '수정', content: '새 본문' })
  assert.deepEqual(await (await fetch(api)).json(), [edited])

  await stopStorage()
  storage = await startStorage(port)
  assert.deepEqual(await (await fetch(storageUrl + '/posts')).json(), [edited])
  assert.deepEqual(await (await fetch(detail)).json(), edited)
  assert.match(await (await fetch(pageUrl)).text(), /<h1>수정<\/h1>/)

  assert.equal((await write(detail, 'DELETE', undefined, alice)).status, 204)
  assert.equal((await fetch(detail)).status, 404)
  assert.equal((await fetch(pageUrl)).status, 404)
  assert.equal((await write(detail, 'PUT', post, alice)).status, 404)
  assert.deepEqual(await (await fetch(api)).json(), [])

  await t.test('제목 검색과 페이지 이동', async () => {
    const fixtures = Array.from({ length: 12 }, (_, index) => ({
      id: `search-${index + 1}`,
      title: `React 예제 ${String(index + 1).padStart(2, '0')}`,
      content: '본문',
      createdAt: new Date(Date.UTC(2026, 0, index + 1)).toISOString(),
    }))
    // 검색어가 본문에만 있는 글과 저장 순서가 날짜와 다른 글도 넣는다.
    for (const fixture of [...fixtures].reverse().concat({
      id: 'body-only', title: '다른 제목', content: 'react', createdAt: '2026-01-13T00:00:00.000Z',
    })) {
      assert.equal((await write(storageUrl + '/posts', 'POST', fixture)).status, 201)
    }

    const query = '?q=%20rEaCt%20&page=3'
    const pageResponse = await fetch(address + '/' + query)
    assert.equal(pageResponse.status, 200)
    const html = await pageResponse.text()
    assert.match(html, /React 예제 02/)
    assert.match(html, /React 예제 01/)
    assert.doesNotMatch(html, /React 예제 03|다른 제목/)
    assert.match(html, /href="\/\?q=rEaCt&amp;page=2"/)
    assert.match(html, /aria-current="page"/)

    const firstPage = await (await fetch(api + '?q=react&page=0')).json()
    assert.deepEqual(firstPage, {
      posts: fixtures.slice(7).reverse(), page: 1, pageSize: 5, totalPosts: 12, totalPages: 3,
    })
    const secondPage = await (await fetch(api + '?q=react&page=2')).json()
    assert.deepEqual(secondPage, {
      posts: fixtures.slice(2, 7).reverse(), page: 2, pageSize: 5, totalPosts: 12, totalPages: 3,
    })
    const lastPage = await (await fetch(api + '?q=react&page=999')).json()
    assert.deepEqual(lastPage, {
      posts: fixtures.slice(0, 2).reverse(), page: 3, pageSize: 5, totalPosts: 12, totalPages: 3,
    })
    assert.deepEqual(await (await fetch(api + '?q=missing')).json(), {
      posts: [], page: 1, pageSize: 5, totalPosts: 0, totalPages: 0,
    })
    const emptySearch = await fetch(address + '/?q=missing')
    assert.match(await emptySearch.text(), /검색 결과가 없습니다/)
    assert.equal((await (await fetch(api)).json()).length, 13)
    assert.equal((await fetch(api + '/body-only')).status, 200)
    assert.equal((await write(api + '/body-only', 'DELETE', undefined, alice)).status, 403)

    for (let index = 13; index <= 50; index += 1) {
      assert.equal((await write(storageUrl + '/posts', 'POST', {
        id: `search-${index}`,
        title: `React 예제 ${index}`,
        content: '본문',
        createdAt: new Date(Date.UTC(2026, 0, index)).toISOString(),
      })).status, 201)
    }
    const firstNav = await (await fetch(address + '/?q=react')).text()
    assert.ok(firstNav?.includes('data-slot="pagination"'))
    assert.match(firstNav, /aria-label="첫 페이지"[^>]*disabled/)
    assert.match(firstNav, /aria-label="마지막 페이지"[^>]*href="\/\?q=react&amp;page=10"/)
    assert.equal((firstNav.match(/data-slot="pagination-ellipsis"/g) ?? []).length, 1)
    assert.doesNotMatch(firstNav, /aria-label="3페이지"/)

    const middle = await (await fetch(address + '/?q=react&page=5')).text()
    assert.match(middle, /aria-current="page"[^>]*aria-label="5페이지"/)
    assert.match(middle, /aria-label="이전 페이지"[^>]*href="\/\?q=react&amp;page=4"/)
    assert.match(middle, /aria-label="다음 페이지"[^>]*href="\/\?q=react&amp;page=6"/)
  })
})
