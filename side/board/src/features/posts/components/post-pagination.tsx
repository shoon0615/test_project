import { IntentLink as Link } from '@/common/components/navigation/intent-link'
import { ChevronsLeft, ChevronsRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/common/components/ui/button'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink
} from '@/common/components/ui/pagination'

function pageHref(query: string, page: number) {
  const params = new URLSearchParams()
  if (query) params.set('q', query)
  if (page > 1) params.set('page', String(page))
  return params.size ? `/?${params}` : '/'
}

function visiblePages(page: number, totalPages: number) {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1)

  const candidates = [1, 2, page - 1, page, page + 1, totalPages - 1, totalPages]
  return [...new Set(candidates)]
    .filter((number) => number >= 1 && number <= totalPages)
    .sort((a, b) => a - b)
}

type PostPaginationProps = { query: string; page: number; totalPages: number }

export function PostPagination({ query, page, totalPages }: PostPaginationProps) {
  if (totalPages <= 1) return null

  const pages = visiblePages(page, totalPages)
  const actions = [
    { label: '첫 페이지', icon: ChevronsLeft, target: 1 },
    { label: '이전 페이지', icon: ChevronLeft, target: Math.max(1, page - 1) },
    { label: '다음 페이지', icon: ChevronRight, target: Math.min(totalPages, page + 1) },
    { label: '마지막 페이지', icon: ChevronsRight, target: totalPages }
  ]

  function renderAction({ label, icon: Icon, target }: (typeof actions)[number]) {
    return (
      <PaginationItem key={label}>
        {target === page ? (
          <Button type="button" variant="ghost" size="icon-sm" aria-label={label} disabled>
            <Icon aria-hidden="true" />
          </Button>
        ) : (
          <PaginationLink asChild size="icon-sm" aria-label={label}>
            <Link href={pageHref(query, target)}>
              <Icon aria-hidden="true" />
            </Link>
          </PaginationLink>
        )}
      </PaginationItem>
    )
  }

  return (
    <Pagination aria-label="게시글 페이지" className="mt-4 border-t border-border pt-4">
      <PaginationContent className="flex-wrap justify-center">
        {actions.slice(0, 2).map(renderAction)}
        {pages.flatMap((number, index) => {
          const previous = pages[index - 1] ?? number
          const item = (
            <PaginationItem key={number}>
              <PaginationLink
                asChild
                isActive={number === page}
                size="icon-sm"
                aria-label={`${number}페이지`}
              >
                <Link href={pageHref(query, number)}>{number}</Link>
              </PaginationLink>
            </PaginationItem>
          )

          if (number - previous > 1) {
            return [
              <PaginationItem key={`gap-${number}`}>
                <PaginationEllipsis className="size-8" />
              </PaginationItem>,
              item
            ]
          }
          return [item]
        })}
        {actions.slice(2).map(renderAction)}
      </PaginationContent>
    </Pagination>
  )
}
