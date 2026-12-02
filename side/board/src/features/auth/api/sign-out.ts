import { request } from '@/common/lib/http-client'
import { paths } from '@/config/paths'

export async function signOut() {
  await request(paths.api.auth('logout'), { method: 'POST' })
}
