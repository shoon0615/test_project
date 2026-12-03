/** 하위 메뉴가 부모보다 우선하며 /members와 /membership을 같은 메뉴로 보지 않습니다. */
export function activeNavigation<Item extends { href: string }>(
  pathname: string,
  items: readonly Item[]
): Item | undefined {
  return items
    .filter(({ href }) => {
      const base = href.replace(/\/+$/, '') || '/'
      return base === '/' || pathname === base || pathname.startsWith(base + '/')
    })
    .sort(
      (left, right) => right.href.replace(/\/+$/, '').length - left.href.replace(/\/+$/, '').length
    )[0]
}
