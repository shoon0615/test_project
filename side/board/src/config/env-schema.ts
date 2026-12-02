import { z } from 'zod'

const optionalValue = z.string().min(1).optional()
const environmentSchema = z
  .object({
    BOARD_STORAGE: z.enum(['json', 'postgres']).default('json'),
    DATABASE_URL: z
      .string()
      .refine((value) => {
        try {
          const url = new URL(value)
          const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
          return (
            ['postgres:', 'postgresql:'].includes(url.protocol) &&
            (local || url.searchParams.get('sslmode') === 'verify-full')
          )
        } catch {
          return false
        }
      })
      .optional(),
    JSON_SERVER_URL: z
      .url()
      .refine((value) => /^https?:\/\//.test(value))
      .default('http://127.0.0.1:3001'),
    BOARD_AUTH_DIR: optionalValue,
    BOARD_ADMIN_AUTH_DIR: optionalValue,
    BOARD_ADMIN_USER: optionalValue,
    BOARD_ADMIN_PASSWORD: optionalValue
  })
  .superRefine((value, context) => {
    if (value.BOARD_STORAGE === 'postgres' && !value.DATABASE_URL) {
      context.addIssue({ code: 'custom', path: ['DATABASE_URL'], message: 'DB 주소가 필요합니다.' })
    }
  })

/** 서버 설정만 검증하며 오류에는 변수 이름만 포함합니다. */
export function parseServerEnvironment(environment: Record<string, string | undefined>) {
  const result = environmentSchema.safeParse(environment)
  if (!result.success) {
    const fields = [...new Set(result.error.issues.map((issue) => issue.path[0]))]
    throw new Error(`서버 환경 변수 형식을 확인해 주세요: ${fields.join(', ')}`)
  }
  return result.data
}
