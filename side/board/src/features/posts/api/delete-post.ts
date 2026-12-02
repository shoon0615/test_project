import { request } from '@/common/lib/http-client'
import { paths } from '@/config/paths'

export async function deletePost(id: string): Promise<void> {
  await request(paths.api.post(id), { method: 'DELETE' })
}
