import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer, type Socket } from 'node:net'
import { createDatabase, sharedDatabase } from '../src/common/server/database'

test('공유 Client는 같은 설정을 재사용하고 다른 DB 주소는 비밀 없이 거부한다', async () => {
  const url = 'postgresql://fixture:private-password@127.0.0.1:1/board_test'
  const db = sharedDatabase(url)
  try {
    assert.equal(sharedDatabase(url), db)
    assert.throws(
      () => sharedDatabase(url.replace('/board_test', '/different_database')),
      (error: unknown) => {
        assert.ok(error instanceof Error)
        assert.match(error.message, /재시작/)
        assert.equal(error.message.includes('private-password'), false)
        assert.equal(error.message.includes('postgresql://'), false)
        return true
      }
    )
    assert.equal(sharedDatabase(url), db)
  } finally {
    await db.$disconnect()
  }
})

test(
  'DB가 TCP 연결 후 응답하지 않아도 연결 대기가 유한 시간 안에 끝난다',
  { timeout: 20000 },
  async () => {
    const sockets = new Set<Socket>()
    const server = createServer((socket) => {
      sockets.add(socket)
      socket.on('close', () => sockets.delete(socket))
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    const address = server.address()
    assert.ok(address && typeof address !== 'string')
    const db = createDatabase(`postgresql://fixture:fixture@127.0.0.1:${address.port}/board_test`)
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      const result = await Promise.race([
        db.$queryRaw`SELECT 1`.then(
          () => 'unexpected-success',
          () => 'connection-rejected'
        ),
        new Promise<string>((resolve) => {
          timer = setTimeout(() => resolve('test-deadline-exceeded'), 13000)
        })
      ])
      assert.equal(result, 'connection-rejected')
    } finally {
      clearTimeout(timer)
      for (const socket of sockets) socket.destroy()
      await db.$disconnect()
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve()))
      )
    }
  }
)
