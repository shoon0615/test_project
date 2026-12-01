import { request } from '@/common/lib/http-client'
import type { Post, PostInput } from './model'

export async function savePost(input: PostInput, id?: string): Promise<Post> {
  const response = await request(id ? '/api/posts/' + encodeURIComponent(id) : '/api/posts', {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input)
  })
  return response.json()
}

export async function deletePost(id: string): Promise<void> {
  await request('/api/posts/' + encodeURIComponent(id), { method: 'DELETE' })
}
