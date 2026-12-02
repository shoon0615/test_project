import { requestJson } from '@/common/lib/http-client'
import { paths } from '@/config/paths'
import { memberSchema, type SignupInput } from '@/domain/auth/model'

export function signup(credentials: SignupInput) {
  return requestJson(paths.api.auth('signup'), memberSchema, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials)
  })
}
