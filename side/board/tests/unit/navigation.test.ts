import { expect, test } from 'vitest'
import { activeNavigation } from '@/common/lib/navigation'

const items = [
  { href: '/admin', label: '게시글' },
  { href: '/admin/members', label: '회원' },
  { href: '/admin/members/roles', label: '권한' }
]

test.each([
  ['/admin', '게시글'],
  ['/admin/posts/1', '게시글'],
  ['/admin/members/42', '회원'],
  ['/admin/members/roles/1', '권한'],
  ['/admin/membership', '게시글'],
  ['/outside', undefined]
])('여러 메뉴에서 %s의 가장 구체적인 경로를 선택한다', (pathname, label) => {
  expect(activeNavigation(pathname, items)?.label).toBe(label)
  expect(activeNavigation(pathname, [...items].reverse())?.label).toBe(label)
})

test('root와 끝 슬래시를 가진 메뉴도 판정한다', () => {
  expect(activeNavigation('/members/1', [{ href: '/' }, { href: '/members/' }])?.href).toBe(
    '/members/'
  )
  expect(activeNavigation('/other', [{ href: '/' }])?.href).toBe('/')
})
