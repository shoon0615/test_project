import type { z } from 'zod'

type JsonInput<Data = unknown> =
  { ok: true; data: Data } | { ok: false; status: number; error: string }

export async function readJsonInput(request: Request, limit: number): Promise<JsonInput> {
  try {
    const reader = request.body?.getReader()
    if (!reader) throw new Error('본문 없음')

    const chunks: Uint8Array[] = []
    let size = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > limit) {
        await reader.cancel()
        return { ok: false, status: 413, error: '요청 데이터가 너무 큽니다.' }
      }
      chunks.push(value)
    }
    return { ok: true, data: JSON.parse(Buffer.concat(chunks).toString('utf8')) }
  } catch {
    return { ok: false, status: 400, error: 'JSON 형식을 확인해 주세요.' }
  }
}

/** 문법/크기 오류를 보존하고 검증·변환된 데이터만 업무 코드에 전달합니다. */
export async function readValidatedJson<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
  { limit, message }: { limit: number; message: string }
): Promise<JsonInput<z.output<Schema>>> {
  const input = await readJsonInput(request, limit)
  if (!input.ok) return input
  const result = schema.safeParse(input.data)
  return result.success
    ? { ok: true, data: result.data }
    : { ok: false, status: 400, error: message }
}
