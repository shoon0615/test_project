import { requestJson } from '@/common/lib/http-client'
import { paths } from '@/config/paths'
import { memberSchema, type Credentials } from '@/domain/auth/model'

export function login(credentials: Credentials) {
  return requestJson(paths.api.auth('login'), memberSchema, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials)
  })
}
