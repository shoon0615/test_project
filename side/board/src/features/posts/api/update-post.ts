import { requestJson } from '@/common/lib/http-client'
import { paths } from '@/config/paths'
import { postSchema, type PostInput } from '@/domain/posts/model'

export function updatePost(id: string, input: PostInput) {
  return requestJson(paths.api.post(id), postSchema, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input)
  })
}
