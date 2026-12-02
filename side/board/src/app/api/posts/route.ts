import { postJson, readPostInput } from '@/features/posts/server/http'
import { paths } from '@/config/paths'
import { requirePostMember } from '@/features/posts/server/access'
import { createPost, listPostPage, listPosts } from '@/domain/posts/server/repository'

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
  return postJson(post, 201, { Location: paths.api.post(post.id) })
}
