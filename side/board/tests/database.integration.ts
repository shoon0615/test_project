import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createDatabase } from '../src/common/server/database'
import { PrismaClient } from '../src/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { createPostRepository } from '../src/domain/posts/server/postgres-repository'
import { createAuthRepository } from '../src/domain/auth/server/postgres-auth'

const address = process.env.TEST_DATABASE_URL
if (
  !address ||
  !['localhost', '127.0.0.1'].includes(new URL(address).hostname) ||
  new URL(address).pathname !== '/board_test'
) {
  throw new Error('TEST_DATABASE_URL은 로컬 전용 board_test DB만 허용합니다.')
}
const db = createDatabase(address)
const other = createDatabase(address)
const posts = createPostRepository(db)
const second = createPostRepository(other)
const auth = createAuthRepository(db)
const owner = { id: 'integration-owner', displayName: '테스트 작성자' }

before(async () => {
  await db.member.create({
    data: {
      ...owner,
      username: 'integration_owner',
      salt: '00',
      passwordHash: '00',
      passwordParameters: {}
    }
  })
})
after(async () => {
  await db.moderationEvent.deleteMany({ where: { targetPostId: { startsWith: 'integration-' } } })
  await db.post.deleteMany({ where: { authorId: owner.id } })
  await db.member.delete({ where: { id: owner.id } })
  await Promise.all([db.$disconnect(), other.$disconnect()])
})

test('DB 검색은 %와 _를 문자로 검색하고 공개 DTO에 운영 정보를 노출하지 않는다', async () => {
  const post = await posts.create({ title: 'integration-100%_정상', content: '본문' }, owner)
  const page = await posts.page({ q: '%_', page: 999 })
  assert.equal(page.total, 1)
  assert.equal(page.page, 1)
  assert.equal(page.posts[0].id, post.id)
  assert.equal('revision' in page.posts[0], false)
  assert.equal('moderationHistory' in page.posts[0], false)
  const empty = await posts.page({ q: '없는 검색어', page: 4 })
  assert.equal(empty.page, 1)
  assert.equal(empty.totalPages, 0)
  assert.equal(
    await posts.update(post.id, { title: '침입', content: '본문' }, 'other-member'),
    undefined
  )
  assert.equal(await posts.remove(post.id, 'other-member'), false)
})

test('두 DB 연결의 동일 revision 변경은 하나만 성공하고 숨김 글은 공개 조회에서 제외된다', async () => {
  const post = await posts.create({ title: 'integration-동시변경', content: '본문' }, owner)
  const input = { visibility: 'hidden' as const, reason: '검토', revision: 0 }
  const results = await Promise.allSettled([
    posts.moderate(post.id, input, 'admin'),
    second.moderate(post.id, input, 'admin')
  ])
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1)
  assert.equal(results.filter((r) => r.status === 'rejected').length, 1)
  assert.equal(await posts.find(post.id), undefined)
  assert.equal(await posts.update(post.id, { title: '수정', content: '본문' }, owner.id), undefined)
  assert.equal(await posts.remove(post.id, owner.id), false)
  const stored = await posts.findStored(post.id)
  assert.equal(stored?.revision, 1)
  assert.equal(stored?.moderationHistory.length, 1)
  await posts.moderate(post.id, { visibility: 'public', revision: 1, reason: '복구' }, 'admin')
  assert.equal(await posts.remove(post.id, owner.id), true)
  const events = await db.moderationEvent.findMany({ where: { targetPostId: post.id } })
  assert.equal(events.length, 2)
  assert.ok(events.every((event) => event.postId === null))
  await db.moderationEvent.deleteMany({ where: { targetPostId: post.id } })
})

test('이력 INSERT가 실패하면 상태와 revision도 rollback한다', async () => {
  const post = await posts.create({ title: 'integration-rollback', content: '본문' }, owner)
  await assert.rejects(
    posts.moderate(post.id, { visibility: 'hidden', revision: 0, reason: 'x'.repeat(501) }, 'admin')
  )
  const stored = await posts.findStored(post.id)
  assert.equal(stored?.visibility, 'public')
  assert.equal(stored?.revision, 0)
  assert.equal(stored?.moderationHistory.length, 0)
})

test('작성자 필터와 정렬은 탭·줄바꿈·NBSP를 JavaScript trim과 동일하게 처리한다', async () => {
  const ids: string[] = []
  try {
    for (const [index, authorName] of ['\t', '\n', '\u00a0', '\ufeff', ' 정상 '].entries()) {
      const post = await posts.create(
        { title: 'integration-whitespace-' + index, content: '본문' },
        owner
      )
      ids.push(post.id)
      await db.post.update({ where: { id: post.id }, data: { authorName } })
    }
    const result = await posts.page(
      { q: 'integration-whitespace-', page: 1, author: 'unassigned', sort: 'author', order: 'asc' },
      true
    )
    assert.equal(result.total, 4)
    const assigned = await posts.page(
      { q: 'integration-whitespace-', page: 1, author: 'assigned' },
      true
    )
    assert.equal(assigned.total, 1)
  } finally {
    await db.post.deleteMany({ where: { id: { in: ids } } })
  }
})

test('DB 계정 중복을 차단하고 세션은 다른 연결에서도 조회·폐기·만료된다', async () => {
  const account = {
    id: 'integration-account',
    username: 'integration_account',
    displayName: '회원',
    salt: '00',
    passwordHash: '00'
  }
  assert.equal(await auth.insertAccount(account), true)
  assert.equal(await auth.insertAccount({ ...account, id: 'integration-duplicate' }), false)
  assert.equal((await auth.account('integration_account'))?.id, account.id)
  await auth.startMemberSession('a'.repeat(64), account.id, new Date(Date.now() + 60000))
  const otherAuth = createAuthRepository(other)
  assert.equal((await otherAuth.memberSession('a'.repeat(64)))?.id, account.id)
  await auth.startMemberSession(
    'b'.repeat(64),
    account.id,
    new Date(Date.now() + 60000),
    'a'.repeat(64)
  )
  assert.equal(await otherAuth.memberSession('a'.repeat(64)), null)
  await auth.startMemberSession('c'.repeat(64), account.id, new Date(0))
  assert.equal(await auth.memberSession('c'.repeat(64)), null)
  await auth.deleteMemberSession('b'.repeat(64))
  assert.equal(await otherAuth.memberSession('b'.repeat(64)), null)
  await auth.startAdminSession('d'.repeat(64), 'integration-admin', new Date(Date.now() + 60000))
  assert.equal((await otherAuth.adminSession('d'.repeat(64)))?.username, 'integration-admin')
  await auth.deleteAdminSession('d'.repeat(64))
  assert.equal(await otherAuth.adminSession('d'.repeat(64)), null)
  await db.member.delete({ where: { id: account.id } })
  await db.adminIdentity.delete({ where: { username: 'integration-admin' } })
})

test('한국어·영문 제목 정렬은 현재 localeCompare ko 계약과 일치한다', async () => {
  const ids: string[] = []
  const titles = ['나', '가', 'A', 'a', '한글']
  try {
    for (const title of titles) {
      const post = await posts.create(
        { title: 'integration-sort-' + title, content: '본문' },
        owner
      )
      ids.push(post.id)
    }
    const result = await posts.page(
      { q: 'integration-sort-', page: 1, sort: 'title', order: 'asc' },
      true
    )
    assert.deepEqual(
      result.rows.map((row) => row.title),
      titles.map((title) => 'integration-sort-' + title).sort((a, b) => a.localeCompare(b, 'ko'))
    )
  } finally {
    await db.post.deleteMany({ where: { id: { in: ids } } })
  }
})

test('앱 권한 그룹은 RLS 아래에서 업무 DML만 수행하고 DDL은 거부된다', async () => {
  const url = new URL(address!)
  url.searchParams.set('options', '-c role=board_runtime')
  const runtime = createDatabase(url.toString())
  try {
    const repository = createPostRepository(runtime)
    const post = await repository.create(
      { title: 'integration-runtime', content: '최소 권한' },
      owner
    )
    assert.equal((await repository.find(post.id))?.title, 'integration-runtime')
    await assert.rejects(runtime.$executeRaw`CREATE TABLE board."PermissionProbe" (id integer)`)
    assert.equal(await repository.remove(post.id, owner.id), true)
  } finally {
    await runtime.$disconnect()
  }
})

test('회원 세션 조회는 비밀번호 해시·salt·알고리즘 설정을 DB에서 읽지 않는다', async () => {
  const sessionDb = new PrismaClient({
    adapter: new PrismaPg({ connectionString: address, max: 1 }),
    log: [{ emit: 'event', level: 'query' }]
  })
  const statements: string[] = []
  sessionDb.$on('query', (event) => statements.push(event.query))
  const digest = 'e'.repeat(64)
  try {
    await auth.startMemberSession(digest, owner.id, new Date(Date.now() + 60000))
    assert.deepEqual(await createAuthRepository(sessionDb).memberSession(digest), owner)
    assert.ok(statements.length > 0)
    for (const field of ['passwordHash', 'salt', 'passwordAlgorithm', 'passwordParameters'])
      assert.equal(
        statements.some((statement) => statement.includes(`"${field}"`)),
        false,
        `세션 조회는 ${field}를 읽지 않아야 합니다.`
      )
  } finally {
    await auth.deleteMemberSession(digest)
    await sessionDb.$disconnect()
  }
})
