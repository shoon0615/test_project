import { postJson, readPostInput } from '@/server/post-http'
import { requirePostMember } from '@/server/post-access'
import { createPost, listPostPage, listPosts } from '@/server/posts'

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  if (params.has('q') || params.has('page')) {
    return postJson(await listPostPage(params.get('q') ?? '', params.get('page') ?? undefined))
  }
  return postJson(await listPosts())
}

export async function POST(request: Request) {
  const member = await requirePostMember(request)
  if (member instanceof Response) return member

  const input = await readPostInput(request)
  if ('error' in input) return postJson({ error: input.error }, input.status)

  const post = await createPost(input, member)
  return postJson(post, 201, { Location: '/api/posts/' + post.id })
}
