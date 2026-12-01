import { z } from 'zod'

export const filterSchema = z.object({ q: z.string().trim().max(200, '검색어는 200자까지 입력할 수 있습니다.'), author: z.enum(['all', 'assigned', 'unassigned']) })
export type Filters = z.infer<typeof filterSchema>
export type Conditions = Filters & { sort: 'title' | 'author' | 'createdAt'; order: 'asc' | 'desc'; page: number }
export type Row = { id: string; title: string; author: string; createdAt: string; dateLabel: string }
export type Result = { rows: Row[]; total: number; page: number; totalPages: number }

/** URL 조건의 잘못된 값은 기본값으로 보정합니다. */
export function parseConditions(params: URLSearchParams): Conditions {
  const parsed = filterSchema.safeParse({ q: params.get('q') ?? '', author: params.get('author') ?? 'all' })
  const filters = parsed.success ? parsed.data : { q: '', author: 'all' as const }
  const sort = z.enum(['title', 'author', 'createdAt']).catch('createdAt').parse(params.get('sort'))
  const order = z.enum(['asc', 'desc']).catch('desc').parse(params.get('order'))
  const value = params.get('page') ?? ''
  const page = /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? Math.max(1, Number(value)) : 1
  return { ...filters, sort, order, page }
}

/** 기본값을 생략한 관리자 화면 또는 API 주소를 만듭니다. */
export function conditionsUrl(conditions: Conditions, base = '/admin') {
  const params = new URLSearchParams()
  if (conditions.q) params.set('q', conditions.q)
  if (conditions.author !== 'all') params.set('author', conditions.author)
  if (conditions.sort !== 'createdAt') params.set('sort', conditions.sort)
  if (conditions.order !== 'desc') params.set('order', conditions.order)
  if (conditions.page > 1) params.set('page', String(conditions.page))
  return params.size ? `${base}?${params}` : base
}
