import assert from 'node:assert/strict'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import jsonServer from 'json-server'

test('Next.js 게시판 화면과 게시글 CRUD', { timeout: 20_000 }, async (t) => {
  const tempDir = await mkdtemp(join(tmpdir(), 'board-json-server-'))
  const dbFile = join(tempDir, 'db.json')
  await writeFile(dbFile, '{"posts":[]}')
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
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1', JSON_SERVER_URL: storageUrl, BOARD_BO_PREVIEW: '1' },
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
  const write = (url, method, body) => fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      // 저장소 재시작 전에 테스트가 직접 연 HTTP 연결을 남기지 않는다.
      ...(url.startsWith(storageUrl + '/') && { Connection: 'close' }),
    },
    body: JSON.stringify(body),
  })
  assert.deepEqual(await (await fetch(api)).json(), [])

  await t.test('관리자 게시글 목록과 검색·페이징', async () => {
    const admin = address + '/admin'
    const empty = await fetch(admin)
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
    const filtered = await (await fetch(address + '/api/admin/posts?author=assigned&sort=title&order=asc')).json()
    assert.equal(filtered.total, 1)
    assert.equal(filtered.rows[0].title, '관리 예제 6')
    const sorted = await (await fetch(address + '/api/admin/posts?author=unassigned&sort=title&order=asc')).json()
    assert.equal(sorted.total, 5)
    assert.deepEqual(sorted.rows.map((row) => row.title), ['관리 예제 1', '관리 예제 2', '관리 예제 3', '관리 예제 4', '관리 예제 5'])
    const secondPage = await (await fetch(address + '/api/admin/posts?sort=title&order=asc&page=2')).json()
    assert.equal(secondPage.rows[0].title, '관리 예제 6')
    const fallback = await (await fetch(address + '/api/admin/posts?sort=wrong&order=wrong&page=wrong')).json()
    assert.equal(fallback.page, 1)
    assert.equal(fallback.rows[0].title, '관리 예제 6')
    const firstPage = await (await fetch(admin + '?q=관리')).text()
    assert.match(firstPage, /관리자 게시글 목록/)
    assert.match(firstPage, /게시판 회원/)
    assert.match(firstPage, /작성자 미지정/)
    assert.match(firstPage, /href="\/admin\/posts\/preview-6"/)
    const detail = await fetch(admin + '/posts/preview-6')
    assert.equal(detail.status, 200)
    const detailHtml = await detail.text()
    assert.match(detailHtml, /관리 예제 6/)
    assert.match(detailHtml, /게시판 회원/)
    assert.match(detailHtml, /본문/)
    assert.match(detailHtml, /href="\/admin"/)
    assert.equal((await fetch(admin + '/posts/없는글')).status, 404)
    assert.ok(firstPage.indexOf('관리 예제 6') < firstPage.indexOf('관리 예제 2'))
    assert.doesNotMatch(firstPage, /관리 예제 1/)
    assert.match(firstPage, /aria-label="다음 페이지"/)
    assert.match(firstPage, /aria-label="첫 페이지"/)
    assert.match(firstPage, /aria-label="마지막 페이지"/)
    assert.match(firstPage, /MuiPagination-root/)
    assert.match(firstPage, /href="[^"]*page=2"/)

    const lastPage = await (await fetch(admin + '?q=관리&page=99')).text()
    assert.match(lastPage, /관리 예제 1/)
    assert.doesNotMatch(lastPage, /관리 예제 6/)
    assert.match(lastPage, /2 \/ 2 페이지/)
    assert.match(await (await fetch(admin + '?q=없는제목')).text(), /검색 결과가 없습니다/)

    for (const post of fixtures) {
      assert.equal((await write(storageUrl + '/posts/' + post.id, 'DELETE')).status, 200)
    }
  })
  assert.equal((await write(api, 'POST', { title: ' ', content: '본문' })).status, 400)
  assert.equal((await fetch(api, { method: 'POST', body: '{' })).status, 400)

  const created = await write(api, 'POST', { title: ' 첫 글 ', content: '본문' })
  assert.equal(created.status, 201)
  const post = await created.json()
  assert.equal(post.title, '첫 글')
  const detail = api + '/' + post.id
  assert.deepEqual(await (await fetch(detail)).json(), post)
  const pageUrl = address + '/posts/' + post.id
  const postPage = await fetch(pageUrl)
  assert.equal(postPage.status, 200)
  assert.match(await postPage.text(), /<h1>첫 글<\/h1>/)
  assert.match(await (await fetch(address)).text(), /첫 글/)

  const updated = await write(detail, 'PUT', { title: '수정', content: '새 본문' })
  assert.equal(updated.status, 200)
  const edited = await updated.json()
  assert.deepEqual(edited, { ...post, title: '수정', content: '새 본문' })
  assert.deepEqual(await (await fetch(api)).json(), [edited])

  await stopStorage()
  storage = await startStorage(port)
  assert.deepEqual(await (await fetch(storageUrl + '/posts')).json(), [edited])
  assert.deepEqual(await (await fetch(detail)).json(), edited)
  assert.match(await (await fetch(pageUrl)).text(), /<h1>수정<\/h1>/)

  assert.equal((await fetch(detail, { method: 'DELETE' })).status, 204)
  assert.equal((await fetch(detail)).status, 404)
  assert.equal((await fetch(pageUrl)).status, 404)
  assert.equal((await write(detail, 'PUT', post)).status, 404)
  assert.deepEqual(await (await fetch(api)).json(), [])
})
