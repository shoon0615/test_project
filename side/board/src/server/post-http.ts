import { postInputSchema, type PostInput } from '@/post'
import { readJsonInput } from '@/server/read-json-input'

type InputError = { status: number; error: string }
const maxBodySize = 64 * 1024

export function postJson(data: unknown, status = 200, headers?: HeadersInit): Response {
  const responseHeaders = new Headers(headers)
  responseHeaders.set('Cache-Control', 'no-store')
  return Response.json(data, { status, headers: responseHeaders })
}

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
