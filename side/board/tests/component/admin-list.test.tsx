import { expect, test } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw/http'
import { apiServer, adminPostsUrl } from '../support/api-server'
import { renderAdmin } from '../support/render-admin'

const result = {
  rows: [
    {
      id: 'fixture-post',
      title: 'Prisma 검색 결과',
      author: '검증 회원',
      createdAt: '2026-12-03T00:00:00.000Z',
      dateLabel: '2026. 12. 3.',
      visibility: 'public'
    }
  ],
  total: 1,
  page: 1,
  totalPages: 1
}

function searchConditions(request: Request) {
  const params = new URL(request.url).searchParams
  return {
    q: params.get('q'),
    author: params.get('author'),
    visibility: params.get('visibility'),
    sort: params.get('sort'),
    order: params.get('order')
  }
}

test('실패 후 재시도하면 적용된 검색·필터·정렬 조건을 유지하고 목록을 복구한다', async () => {
  const requests: ReturnType<typeof searchConditions>[] = []
  apiServer.use(
    http.get(adminPostsUrl, ({ request }) => {
      requests.push(searchConditions(request))
      return requests.length === 1
        ? HttpResponse.json({ error: '조회 실패' }, { status: 503 })
        : HttpResponse.json(result)
    })
  )
  const { user } = renderAdmin({
    searchParams: '?q=Prisma&author=assigned&visibility=public&sort=title&order=asc'
  })
  expect((await screen.findByRole('alert')).textContent).toContain('목록을 갱신하지 못했습니다')
  await user.click(screen.getByRole('button', { name: '다시 시도' }))
  expect(await screen.findByRole('link', { name: 'Prisma 검색 결과' })).not.toBeNull()
  expect(requests).toHaveLength(2)
  expect(requests[1]).toEqual(requests[0])
  expect(requests[1]).toEqual({
    q: 'Prisma',
    author: 'assigned',
    visibility: 'public',
    sort: 'title',
    order: 'asc'
  })
  expect(screen.queryByRole('alert')).toBeNull()
})

test.each([401, 403])('인증 오류 %s에서는 이전 목록과 재시도 버튼을 숨긴다', async (status) => {
  let calls = 0
  apiServer.use(
    http.get(adminPostsUrl, () => {
      calls++
      return HttpResponse.json(result)
    })
  )
  const { client } = renderAdmin({ automaticRetry: true })
  await screen.findByRole('link', { name: 'Prisma 검색 결과' })
  apiServer.use(
    http.get(adminPostsUrl, () => {
      calls++
      return HttpResponse.json({ error: '접근 거부' }, { status })
    })
  )
  await client.invalidateQueries({ queryKey: ['admin-posts'] })
  expect((await screen.findByRole('alert')).textContent).toContain('관리자 인증을 다시 확인')
  expect(calls).toBe(2)
  expect(screen.queryByRole('search')).toBeNull()
  expect(screen.queryByRole('table')).toBeNull()
  expect(screen.queryByRole('button', { name: '다시 시도' })).toBeNull()
})

test('운영 자동 재시도 정책은 503을 한 번만 재시도하고 성공하면 복구한다', async () => {
  let calls = 0
  apiServer.use(
    http.get(adminPostsUrl, () =>
      ++calls === 1
        ? HttpResponse.json({ error: '일시 실패' }, { status: 503 })
        : HttpResponse.json(result)
    )
  )
  renderAdmin({ automaticRetry: true })
  await screen.findByRole('link', { name: 'Prisma 검색 결과' })
  expect(calls).toBe(2)
})

test('새 검색은 제목을 반영하고 첫 페이지로 이동한다', async () => {
  const queries: URLSearchParams[] = []
  apiServer.use(
    http.get(adminPostsUrl, ({ request }) => {
      queries.push(new URL(request.url).searchParams)
      return HttpResponse.json({
        ...result,
        page: new URL(request.url).searchParams.get('page') === '2' ? 2 : 1,
        total: 6,
        totalPages: 2
      })
    })
  )
  const { user } = renderAdmin({ searchParams: '?page=2' })
  await screen.findByRole('link', { name: 'Prisma 검색 결과' })
  await user.type(screen.getByLabelText('제목 검색'), 'Prisma')
  await user.click(screen.getByRole('button', { name: '검색' }))
  await waitFor(() =>
    expect(queries.some((params) => params.get('q') === 'Prisma' && !params.has('page'))).toBe(true)
  )
})

test('실패 후 재시도는 Suspense 로딩으로 전환하고 목록을 복구한다', async () => {
  let calls = 0
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  apiServer.use(
    http.get(adminPostsUrl, async () => {
      calls++
      if (calls === 1) return HttpResponse.json({ error: '일시 실패' }, { status: 503 })
      await gate
      return HttpResponse.json(result)
    })
  )
  const { user } = renderAdmin({ searchParams: '?q=Prisma' })
  await screen.findByRole('alert')
  try {
    await user.click(screen.getByRole('button', { name: '다시 시도' }))
    await waitFor(() => expect(calls).toBe(2))
    expect((await screen.findByRole('status')).textContent).toContain('게시글을 조회하는 중입니다')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('button', { name: '다시 시도' })).toBeNull()
    expect(screen.getByRole('search')).not.toBeNull()
    expect(calls).toBe(2)
    release()
    await screen.findByRole('link', { name: 'Prisma 검색 결과' })
    expect(screen.queryByRole('button', { name: '다시 조회 중…' })).toBeNull()
  } finally {
    release()
  }
})

test('조회가 실패해도 검색 폼으로 조건을 바꾸면 오류 경계를 초기화한다', async () => {
  const queries: string[] = []
  apiServer.use(
    http.get(adminPostsUrl, ({ request }) => {
      const q = new URL(request.url).searchParams.get('q') ?? ''
      queries.push(q)
      return q === 'Prisma'
        ? HttpResponse.json(result)
        : HttpResponse.json({ error: '조회 실패' }, { status: 503 })
    })
  )
  const { user } = renderAdmin()
  await screen.findByRole('alert')
  await user.type(screen.getByLabelText('제목 검색'), 'Prisma')
  await user.click(screen.getByRole('button', { name: '검색' }))
  await screen.findByRole('link', { name: 'Prisma 검색 결과' })
  expect(queries).toEqual(['', 'Prisma'])
  expect(screen.queryByRole('alert')).toBeNull()
})

test('재시도가 다시 실패해도 오류를 표시하고 다음 시도로 복구한다', async () => {
  let calls = 0
  apiServer.use(
    http.get(adminPostsUrl, () =>
      ++calls < 3
        ? HttpResponse.json({ error: '조회 실패' }, { status: 503 })
        : HttpResponse.json(result)
    )
  )
  const { user } = renderAdmin()
  await screen.findByRole('alert')
  await user.click(screen.getByRole('button', { name: '다시 시도' }))
  await waitFor(() => expect(calls).toBe(2))
  await screen.findByRole('alert')
  await user.click(screen.getByRole('button', { name: '다시 시도' }))
  await screen.findByRole('link', { name: 'Prisma 검색 결과' })
  expect(calls).toBe(3)
})

test('캐시가 있는 재조회는 목록을 유지하고 완료된 오류는 경계에 전달한다', async () => {
  apiServer.use(http.get(adminPostsUrl, () => HttpResponse.json(result)))
  const { client, user } = renderAdmin()
  await screen.findByRole('link', { name: 'Prisma 검색 결과' })
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  apiServer.use(
    http.get(adminPostsUrl, async () => {
      await gate
      return HttpResponse.json({ error: '갱신 실패' }, { status: 503 })
    })
  )
  try {
    const request = client.invalidateQueries({ queryKey: ['admin-posts'] })
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('갱신 중입니다'))
    expect(screen.getByRole('link', { name: 'Prisma 검색 결과' })).not.toBeNull()
    release()
    await request
    await screen.findByRole('alert')
    expect(screen.queryByRole('table')).toBeNull()
    apiServer.use(http.get(adminPostsUrl, () => HttpResponse.json(result)))
    await user.click(screen.getByRole('button', { name: '다시 시도' }))
    await screen.findByRole('link', { name: 'Prisma 검색 결과' })
    expect(screen.queryByRole('alert')).toBeNull()
  } finally {
    release()
  }
})

test('다른 조건의 검색이 끝난 뒤 이전 조회가 늦게 도착해도 목록을 덮어쓰지 않는다', async () => {
  apiServer.use(http.get(adminPostsUrl, () => HttpResponse.json(result)))
  const { user, client } = renderAdmin()
  await screen.findByRole('link', { name: 'Prisma 검색 결과' })
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  apiServer.use(
    http.get(adminPostsUrl, async ({ request }) => {
      if (!new URL(request.url).searchParams.has('q')) {
        await gate
        return HttpResponse.json({
          ...result,
          rows: [{ ...result.rows[0], title: '이전 조건의 결과' }]
        })
      }
      return HttpResponse.json({
        ...result,
        rows: [{ ...result.rows[0], title: '새 조건의 결과' }]
      })
    })
  )
  try {
    const previous = client.invalidateQueries({ queryKey: ['admin-posts'] })
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('갱신 중입니다'))
    await user.type(screen.getByLabelText('제목 검색'), '새 검색')
    await user.click(screen.getByRole('button', { name: '검색' }))
    await screen.findByRole('link', { name: '새 조건의 결과' })
    release()
    await previous
    expect(screen.queryByRole('link', { name: '이전 조건의 결과' })).toBeNull()
    expect(screen.getByRole('link', { name: '새 조건의 결과' })).not.toBeNull()
  } finally {
    release()
  }
})

test('이전에 실패했던 검색 조건으로 돌아가도 다시 조회하고 복구한다', async () => {
  const queries: string[] = []
  apiServer.use(
    http.get(adminPostsUrl, ({ request }) => {
      const q = new URL(request.url).searchParams.get('q') ?? ''
      queries.push(q)
      return queries.length === 1
        ? HttpResponse.json({ error: '처음만 실패' }, { status: 503 })
        : HttpResponse.json(result)
    })
  )
  const { user } = renderAdmin()
  await screen.findByRole('alert')
  await user.type(screen.getByLabelText('제목 검색'), 'Prisma')
  await user.click(screen.getByRole('button', { name: '검색' }))
  await screen.findByRole('link', { name: 'Prisma 검색 결과' })
  await user.click(screen.getByRole('link', { name: '초기화' }))
  await waitFor(() => expect(queries.at(-1)).toBe(''))
  await screen.findByRole('link', { name: 'Prisma 검색 결과' })
  expect(screen.queryByRole('alert')).toBeNull()
  expect(queries.slice(0, 2)).toEqual(['', 'Prisma'])
  // 초기화 링크의 hover prefetch와 명시적 최신 조회는 별도로 허용합니다.
  expect(queries.slice(2).every((q) => q === '')).toBe(true)
})

test('같은 조건으로 검색을 다시 제출해도 실패한 목록이 복구된다', async () => {
  let calls = 0
  apiServer.use(
    http.get(adminPostsUrl, () =>
      ++calls === 1
        ? HttpResponse.json({ error: '처음만 실패' }, { status: 503 })
        : HttpResponse.json(result)
    )
  )
  const { user } = renderAdmin({ searchParams: '?q=Prisma' })
  await screen.findByRole('alert')
  await user.click(screen.getByRole('button', { name: '검색' }))
  await screen.findByRole('link', { name: 'Prisma 검색 결과' })
  expect(calls).toBe(2)
  expect(screen.queryByRole('alert')).toBeNull()
})
