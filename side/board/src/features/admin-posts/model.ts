import { z } from 'zod'

export const filterSchema = z.object({
  q: z.string().trim().max(200, '검색어는 200자까지 입력할 수 있습니다.'),
  author: z.enum(['all', 'assigned', 'unassigned']),
  visibility: z.enum(['all', 'public', 'hidden'])
})
export type Filters = z.infer<typeof filterSchema>
export type Conditions = Filters & {
  sort: 'title' | 'author' | 'createdAt'
  order: 'asc' | 'desc'
  page: number
}
export const rowSchema = z.object({
  id: z.string(),
  title: z.string(),
  author: z.string(),
  createdAt: z.iso.datetime(),
  dateLabel: z.string(),
  visibility: z.enum(['public', 'hidden'])
})
export const resultSchema = z.object({
  rows: rowSchema.array(),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  totalPages: z.number().int().nonnegative()
})
export type Row = z.infer<typeof rowSchema>
export type Result = z.infer<typeof resultSchema>
