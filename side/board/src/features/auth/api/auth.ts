import { jsonBody, request, requestJson } from '@/common/lib/http-client'
import { paths } from '@/config/paths'
import { memberSchema, type Credentials, type SignupInput } from '@/domain/auth/model'

export function login(credentials: Credentials) {
  return requestJson(paths.api.auth('login'), memberSchema, jsonBody('POST', credentials))
}

export function signup(credentials: SignupInput) {
  return requestJson(paths.api.auth('signup'), memberSchema, jsonBody('POST', credentials))
}

export async function signOut() {
  await request(paths.api.auth('logout'), { method: 'POST' })
}
