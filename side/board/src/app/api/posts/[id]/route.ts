import { postJson, postNotFound, readPostInput } from '@/features/posts/server/http'
import { requirePostOwner } from '@/features/posts/server/access'
import { findPost, removePost, updatePost } from '@/domain/posts/server/repository'

type PostRoute = { params: Promise<{ id: string }> }

export async function GET(_request: Request, { params }: PostRoute) {
  const { id } = await params
  const post = await findPost(id)
  return post ? postJson(post) : postNotFound()
}

export async function PUT(request: Request, { params }: PostRoute) {
  const { id } = await params
  const access = await requirePostOwner(request, id)
  if (access instanceof Response) return access

  const input = await readPostInput(request)
  if ('error' in input) return postJson({ error: input.error }, input.status)

  const post = await updatePost(id, input, access.authorId!)
  return post ? postJson(post) : postNotFound()
}

export async function DELETE(request: Request, { params }: PostRoute) {
  const { id } = await params
  const access = await requirePostOwner(request, id)
  if (access instanceof Response) return access

  return (await removePost(id, access.authorId!))
    ? new Response(null, { status: 204 })
    : postNotFound()
}
