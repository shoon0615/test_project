import type { Post } from '@/post'
import { currentMember } from '@/server/auth'
import { postJson, postNotFound } from '@/server/post-http'
import { findPost } from '@/server/posts'
import { acceptsWriteOrigin } from '@/server/request-origin'

export function ownsPost(post: Post, memberId?: string) {
  return Boolean(memberId && post.authorId === memberId)
}

export async function requirePostMember(request: Request) {
  if (!acceptsWriteOrigin(request)) return postJson({ error: '요청 출처를 확인해 주세요.' }, 403)
  return (await currentMember()) ?? postJson({ error: '로그인이 필요합니다.' }, 401)
}

export async function requirePostOwner(request: Request, id: string) {
  const member = await requirePostMember(request)
  if (member instanceof Response) return member
  const post = await findPost(id)
  if (!post) return postNotFound()
  return ownsPost(post, member.id) ? post : postJson({ error: '작성자만 게시글을 수정하거나 삭제할 수 있습니다.' }, 403)
}
