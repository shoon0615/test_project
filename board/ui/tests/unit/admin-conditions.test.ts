import { expect, test } from 'vitest'
import { conditionsUrl, loadConditions } from '@/features/admin-posts/search-params'

test.each(['-1', '2oops', '1.5', '9007199254740992'])(
  '잘못된 페이지 %s는 첫 페이지로 보정한다',
  (page) => {
    expect(loadConditions({ page }).page).toBe(1)
  }
)

test('검색어·필터·정렬·페이지를 URL 왕복 후에도 보존한다', () => {
  const conditions = loadConditions({
    q: ' Prisma ',
    author: 'assigned',
    visibility: 'hidden',
    sort: 'title',
    order: 'asc',
    page: '2'
  })
  expect(conditions.q).toBe('Prisma')
  const restored = loadConditions(
    new URL(conditionsUrl(conditions), 'http://localhost').searchParams
  )
  expect(restored).toEqual(conditions)
})
