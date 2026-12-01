import { test, expect } from '@playwright/test'
import { dehydrate, hydrate } from '@tanstack/react-query'
import { loadConditions, conditionsUrl } from '../src/features/admin-posts/search-params'
import { createQueryClient } from '../src/common/lib/query-client'
import { adminPostsOptions } from '../src/features/admin-posts/queries'

test('URL 조건은 기본값·반복값·잘못된 정수를 안전하게 처리한다', () => {
  const conditions = loadConditions(new URLSearchParams('q=%20한글%20&q=다른값&sort=title&page=2'))
  expect(conditions.q).toBe('한글')
  expect(
    loadConditions(new URL(conditionsUrl(conditions), 'http://localhost').searchParams)
  ).toEqual(conditions)
  for (const page of ['2oops', '-1', '1.5', '9007199254740992'])
    expect(loadConditions({ page }).page).toBe(1)
  expect(loadConditions({ q: 'x'.repeat(201), author: 'invalid', sort: 'invalid' })).toMatchObject({
    q: '',
    author: 'all',
    sort: 'createdAt'
  })
  expect(conditionsUrl(loadConditions({}))).toBe('/admin')
})

test('서버 캐시는 격리되고 hydration·prefetch는 같은 조회 키를 재사용한다', async () => {
  const server = createQueryClient()
  const otherRequest = createQueryClient()
  const browser = createQueryClient()
  const options = adminPostsOptions(loadConditions({}))
  const data = { rows: [], total: 0, page: 1, totalPages: 0 }
  try {
    await server.fetchQuery({ ...options, queryFn: async () => data })
    expect(otherRequest.getQueryData(options.queryKey)).toBeUndefined()
    hydrate(browser, dehydrate(server))
    let requests = 0
    await browser.prefetchQuery({
      ...options,
      queryFn: async () => {
        requests++
        return data
      }
    })
    expect(
      await browser.fetchQuery({
        ...options,
        queryFn: async () => {
          requests++
          return data
        }
      })
    ).toEqual(data)
    expect(requests).toBe(0)
    expect(
      browser.getQueryData(adminPostsOptions(loadConditions({ page: '2' })).queryKey)
    ).toBeUndefined()
  } finally {
    server.clear()
    otherRequest.clear()
    browser.clear()
  }
})
