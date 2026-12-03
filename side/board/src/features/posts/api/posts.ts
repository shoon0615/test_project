import { jsonBody, request, requestJson } from '@/common/lib/http-client'
import { paths } from '@/config/paths'
import { postSchema, type PostInput } from '@/domain/posts/model'

export function createPost(input: PostInput) {
  return requestJson(paths.api.posts, postSchema, jsonBody('POST', input))
}

export function updatePost(id: string, input: PostInput) {
  return requestJson(paths.api.post(id), postSchema, jsonBody('PUT', input))
}

export async function deletePost(id: string): Promise<void> {
  await request(paths.api.post(id), { method: 'DELETE' })
}
