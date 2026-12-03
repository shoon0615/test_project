import { expect, test } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClientProvider, useSuspenseQuery } from '@tanstack/react-query'
import { ErrorBoundary } from 'react-error-boundary'
import { http, HttpResponse } from 'msw/http'
import { z } from 'zod'
import { QueryBoundary } from '@/common/components/feedback/query-boundary'
import { createQueryClient, throwQueryError } from '@/common/lib/query-client'
import { requestJson } from '@/common/lib/http-client'
import { apiServer } from '../support/api-server'
import { queryClients } from '../support/query-clients'

const schema = z.object({ name: z.string() })

function MenuData({ name }: { name: string }) {
  const query = useSuspenseQuery({
    queryKey: ['menu-fixture', name],
    queryFn: () => requestJson(`/api/fixture/${name}`, schema)
  })
  throwQueryError(query)
  return <p>{query.data.name}</p>
}

export function menuClient() {
  const client = createQueryClient()
  client.setDefaultOptions({ queries: { retry: false, gcTime: Infinity } })
  queryClients.add(client)
  return client
}

test('서로 다른 메뉴의 로딩·오류·재시도가 독립적으로 동작한다', async () => {
  const calls = { first: 0, second: 0 }
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  apiServer.use(
    http.get('http://localhost:3000/api/fixture/first', () =>
      ++calls.first === 1
        ? HttpResponse.json({ error: '실패' }, { status: 503 })
        : HttpResponse.json({ name: '첫 메뉴 복구' })
    ),
    http.get('http://localhost:3000/api/fixture/second', async () => {
      calls.second++
      await gate
      return HttpResponse.json({ name: '둘째 메뉴 성공' })
    })
  )
  render(
    <QueryClientProvider client={menuClient()}>
      <section aria-label="첫 메뉴">
        <QueryBoundary errorMessage="첫 메뉴 조회 실패">
          <MenuData name="first" />
        </QueryBoundary>
      </section>
      <section aria-label="둘째 메뉴">
        <QueryBoundary>
          <MenuData name="second" />
        </QueryBoundary>
      </section>
    </QueryClientProvider>
  )
  try {
    const first = within(screen.getByRole('region', { name: '첫 메뉴' }))
    const second = within(screen.getByRole('region', { name: '둘째 메뉴' }))
    expect((await first.findByRole('alert')).textContent).toContain('첫 메뉴 조회 실패')
    expect(second.getByRole('status')).not.toBeNull()
    await userEvent.setup().click(first.getByRole('button', { name: '다시 시도' }))
    await first.findByText('첫 메뉴 복구')
    expect(second.getByRole('status')).not.toBeNull()
    release()
    await second.findByText('둘째 메뉴 성공')
    expect(calls).toEqual({ first: 2, second: 1 })
  } finally {
    release()
  }
})

test('QueryBoundary는 HTTP 접근 오류를 기본적으로 상위 경계로 전달한다', async () => {
  apiServer.use(
    http.get('http://localhost:3000/api/fixture/private', () =>
      HttpResponse.json({ error: '인증 실패' }, { status: 401 })
    )
  )
  render(
    <QueryClientProvider client={menuClient()}>
      <ErrorBoundary fallback={<p role="alert">상위 인증 경계</p>}>
        <QueryBoundary>
          <MenuData name="private" />
        </QueryBoundary>
      </ErrorBoundary>
    </QueryClientProvider>
  )
  expect((await screen.findByRole('alert')).textContent).toBe('상위 인증 경계')
  expect(screen.queryByRole('button', { name: '다시 시도' })).toBeNull()
})
