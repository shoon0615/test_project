import { requestJson } from '@/common/lib/http-client'
import { paths } from '@/config/paths'
import { postSchema, type PostInput } from '@/domain/posts/model'

export function createPost(input: PostInput) {
  return requestJson(paths.api.posts, postSchema, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input)
  })
}
