import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createDatabase } from '../src/common/server/database'
import { readImportSource, applyImport } from '../src/domain/import/server/import-data'

const url = process.env.TEST_DATABASE_URL
if (
  !url ||
  !['localhost', '127.0.0.1'].includes(new URL(url).hostname) ||
  new URL(url).pathname !== '/board_test'
)
  throw new Error('전용 로컬 테스트 DB가 필요합니다.')
const db = createDatabase(url)
const directory = await mkdtemp(join(tmpdir(), 'board-import-'))
const authDirectory = join(directory, 'auth')
await mkdir(join(authDirectory, 'accounts'), { recursive: true })
const post = {
  id: 'import-fixture-post',
  title: '이관',
  content: '본문',
  createdAt: '2026-01-01T00:00:00.000Z',
  authorId: 'import-member',
  authorName: '이관 회원'
}
await writeFile(join(directory, 'db.json'), JSON.stringify({ posts: [post] }))
after(async () => {
  await db.post.deleteMany({ where: { id: post.id } })
  await db.member.deleteMany({ where: { id: 'import-member' } })
  await db.importBatch.deleteMany({ where: { counts: { path: ['fixture'], equals: true } } })
  await db.$disconnect()
  await rm(directory, { recursive: true, force: true })
})

test('없는 작성자는 dry-run에서 거부하고 파일명 로그인 ID와 해시·ID·시각은 이관 후 보존한다', async () => {
  await assert.rejects(readImportSource(join(directory, 'db.json'), authDirectory), /작성자/)
  const account = {
    id: 'import-member',
    displayName: '이관 회원',
    salt: 'ab'.repeat(16),
    passwordHash: 'cd'.repeat(64)
  }
  await writeFile(join(authDirectory, 'accounts', 'migrated_user.json'), JSON.stringify(account))
  const source = await readImportSource(join(directory, 'db.json'), authDirectory)
  assert.equal(source.accounts[0].username, 'migrated_user')
  assert.equal(source.posts[0].visibility, 'public')
  assert.equal(await db.post.findUnique({ where: { id: post.id } }), null)
  assert.equal(await applyImport(db, source), true)
  const saved = await db.member.findUniqueOrThrow({ where: { id: account.id } })
  assert.equal(saved.passwordHash, account.passwordHash)
  assert.equal(saved.salt, account.salt)
  assert.equal(
    (await db.post.findUniqueOrThrow({ where: { id: post.id } })).createdAt.toISOString(),
    post.createdAt
  )
  assert.equal(await applyImport(db, source), false)
  await mkdir(join(authDirectory, 'sessions'), { recursive: true })
  await writeFile(
    join(authDirectory, 'sessions', 'e'.repeat(64) + '.json'),
    JSON.stringify({ member: { id: account.id }, expiresAt: Date.now() + 60000 })
  )
  const withNewSession = await readImportSource(join(directory, 'db.json'), authDirectory)
  await assert.rejects(applyImport(db, withNewSession))
  const changed = {
    ...source,
    fingerprint: 'different-source',
    posts: source.posts.map((p) => ({ ...p, title: '덮어쓰기 시도' }))
  }
  await assert.rejects(applyImport(db, changed))
  assert.equal((await db.post.findUniqueOrThrow({ where: { id: post.id } })).title, '이관')
  await db.importBatch.delete({ where: { fingerprint: source.fingerprint } })
})
