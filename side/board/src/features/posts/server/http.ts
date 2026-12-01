import { postInputSchema, type PostInput } from '@/features/posts/model'
import { readJsonInput } from '@/common/server/read-json-input'
import { noStoreJson } from '@/common/server/json-response'

type InputError = { status: number; error: string }
const maxBodySize = 64 * 1024

export const postJson = noStoreJson

export function postNotFound(): Response {
  return postJson({ error: '게시글을 찾을 수 없습니다.' }, 404)
}

export async function readPostInput(request: Request): Promise<PostInput | InputError> {
  const input = await readJsonInput(request, maxBodySize)
  if (!input.ok) return { status: input.status, error: input.error }

  const result = postInputSchema.safeParse(input.data)
  if (!result.success) {
    return { status: 400, error: '제목은 1~100자, 본문은 1~5,000자로 입력해 주세요.' }
  }
  return result.data
}
