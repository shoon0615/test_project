import { z } from 'zod'

export const filterSchema = z.object({
  q: z.string().trim().max(200, '검색어는 200자까지 입력할 수 있습니다.'),
  author: z.enum(['all', 'assigned', 'unassigned'])
})
export type Filters = z.infer<typeof filterSchema>
export type Conditions = Filters & {
  sort: 'title' | 'author' | 'createdAt'
  order: 'asc' | 'desc'
  page: number
}
export type Row = {
  id: string
  title: string
  author: string
  createdAt: string
  dateLabel: string
}
export type Result = { rows: Row[]; total: number; page: number; totalPages: number }
