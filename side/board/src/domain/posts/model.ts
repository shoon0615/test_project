import { z } from 'zod'

/** FO·BO와 JSON·PostgreSQL이 같은 페이지 크기를 사용합니다. */
export const postPageSize = 5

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

export const visibilitySchema = z.enum(['public', 'hidden'])
export const moderationInputSchema = z.strictObject({
  visibility: visibilitySchema,
  reason: z
    .string()
    .trim()
    .min(1, '사유를 입력해 주세요.')
    .max(500, '사유는 500자 이내로 입력해 주세요.'),
  revision: z
    .number()
    .int()
    .nonnegative()
    .max(Number.MAX_SAFE_INTEGER - 1)
})
export type ModerationInput = z.infer<typeof moderationInputSchema>

export const moderationEventSchema = z.object({
  id: z.string(),
  visibility: visibilitySchema,
  actor: z.string().min(1),
  reason: z.string(),
  createdAt: z.iso.datetime()
})

/** 운영 정보는 저장소·BO에서만 사용하며 공개 응답에는 포함하지 않습니다. */
export const storedPostSchema = postSchema.extend({
  visibility: visibilitySchema.default('public'),
  revision: z.number().int().nonnegative().default(0),
  moderationHistory: moderationEventSchema.array().default([])
})
export type StoredPost = z.infer<typeof storedPostSchema>
