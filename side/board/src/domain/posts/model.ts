import { z } from 'zod'

export const postInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, '제목을 입력해 주세요.')
    .max(100, '제목은 100자 이내로 입력해 주세요.'),
  content: z
    .string()
    .trim()
    .min(1, '본문을 입력해 주세요.')
    .max(5000, '본문은 5,000자 이내로 입력해 주세요.')
})

export type PostInput = z.infer<typeof postInputSchema>

export const postSchema = z.object({
  id: z.string(),
  title: z.string(),
  content: z.string(),
  createdAt: z.iso.datetime(),
  authorId: z.string().nullish(),
  authorName: z.string().nullish()
})
export type Post = z.infer<typeof postSchema>
export type PostAuthor = { id: string; displayName: string }
