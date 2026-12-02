import { z } from 'zod'

const optionalValue = z.string().min(1).optional()
const environmentSchema = z.object({
  JSON_SERVER_URL: z
    .url()
    .refine((value) => /^https?:\/\//.test(value))
    .default('http://127.0.0.1:3001'),
  BOARD_AUTH_DIR: optionalValue,
  BOARD_ADMIN_AUTH_DIR: optionalValue,
  BOARD_ADMIN_USER: optionalValue,
  BOARD_ADMIN_PASSWORD: optionalValue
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
