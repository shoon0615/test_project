import { getAdminAccess, getAdminIdentity } from '@/domain/auth/server/admin-session'
import { moderationInputSchema } from '@/domain/posts/model'
import { moderatePost, ModerationConflict } from '@/domain/posts/server/moderation'
import { noStoreJson } from '@/common/server/json-response'
import { readJsonInput } from '@/common/server/read-json-input'
import { acceptsWriteOrigin } from '@/common/server/request-origin'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if ((await getAdminAccess()) !== 'allowed')
    return noStoreJson({ error: '관리자 로그인이 필요합니다.' }, 401)
  if (!acceptsWriteOrigin(request)) return noStoreJson({ error: '요청 출처를 확인해 주세요.' }, 403)
  const actor = await getAdminIdentity()
  if (!actor)
    return noStoreJson({ error: '처리자 확인을 위해 관리자 계정으로 다시 로그인해 주세요.' }, 401)
  const body = await readJsonInput(request, 8 * 1024)
  if (!body.ok) return noStoreJson({ error: body.error }, body.status)
  const parsed = moderationInputSchema.safeParse(body.data)
  if (!parsed.success)
    return noStoreJson({ error: '공개 상태·사유(1~500자)·revision을 확인해 주세요.' }, 400)
  const { id } = await params
  try {
    const post = await moderatePost(id, parsed.data, actor)
    return post ? noStoreJson(post) : noStoreJson({ error: '게시글을 찾을 수 없습니다.' }, 404)
  } catch (error) {
    if (error instanceof ModerationConflict) return noStoreJson({ error: error.message }, 409)
    return noStoreJson(
      { error: '저장소에 접근하지 못했습니다. 상태를 다시 확인한 후 재시도해 주세요.' },
      503
    )
  }
}
