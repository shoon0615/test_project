import { request } from '@/common/lib/http-client'
import type { SignupInput } from './model'

export async function submitCredentials(action: 'login' | 'signup', credentials: SignupInput) {
  await request('/api/auth/' + action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials)
  })
}

export async function signOut() {
  await request('/api/auth/logout', { method: 'POST' })
}
