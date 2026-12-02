import { z } from 'zod'

const username = z
  .string()
  .trim()
  .regex(/^[a-z0-9_-]{3,24}$/i, '아이디는 영문, 숫자, 밑줄, 하이픈으로 3~24자를 입력해 주세요.')
const password = z
  .string()
  .min(12, '비밀번호는 12자 이상 입력해 주세요.')
  .max(128, '비밀번호는 128자 이하로 입력해 주세요.')

export const credentialsSchema = z.object({ username, password })
export type Credentials = z.infer<typeof credentialsSchema>
export const signupSchema = credentialsSchema.extend({
  displayName: z
    .string()
    .trim()
    .min(1, '표시 이름을 입력해 주세요.')
    .max(24, '표시 이름은 24자 이하로 입력해 주세요.')
})
export const loginFormSchema = credentialsSchema.extend({ displayName: z.string() })
export type SignupInput = z.infer<typeof signupSchema>

export const memberSchema = z.object({ id: z.string(), displayName: z.string() })
export type Member = z.infer<typeof memberSchema>
