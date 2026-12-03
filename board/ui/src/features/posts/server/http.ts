import { postInputSchema, type PostInput } from '@/domain/posts/model'
import { readValidatedJson } from '@/common/server/read-json-input'
import { noStoreJson } from '@/common/server/json-response'

type InputError = { status: number; error: string }
const maxBodySize = 64 * 1024

export const postJson = noStoreJson

export function postNotFound(): Response {
  return postJson({ error: '게시글을 찾을 수 없습니다.' }, 404)
}

export async function readPostInput(request: Request): Promise<PostInput | InputError> {
  const input = await readValidatedJson(request, postInputSchema, {
    limit: maxBodySize,
    message: '제목은 1~100자, 본문은 1~5,000자로 입력해 주세요.'
  })
  return input.ok ? input.data : { status: input.status, error: input.error }
}
