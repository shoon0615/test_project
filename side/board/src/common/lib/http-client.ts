import type { z } from 'zod'

/** HTTP 상태를 보존해 인증 실패와 재시도 가능한 오류를 구분합니다. */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message)
    this.name = 'HttpError'
  }
}

export function isAccessError(error: unknown): error is HttpError {
  return error instanceof HttpError && [401, 403].includes(error.status)
}

/** JSON 쓰기 요청의 헤더와 직렬화를 통일합니다. 응답 검증은 requestJson이 담당합니다. */
export function jsonBody(method: 'POST' | 'PUT' | 'PATCH', body: unknown): RequestInit {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
}

export async function request(url: string, options?: RequestInit): Promise<Response> {
  let response: Response
  try {
    response = await fetch(url, options)
  } catch (error) {
    if (options?.signal?.aborted) throw error
    throw new Error('서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.')
  }
  if (!response.ok) {
    const result = await response.json().catch(() => null)
    throw new HttpError(
      response.status,
      typeof result?.error === 'string' ? result.error : '요청을 처리하지 못했습니다.'
    )
  }
  return response
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '요청을 처리하지 못했습니다.'
}

export class ResponseFormatError extends Error {
  constructor() {
    super('서버 응답 형식을 확인할 수 없습니다.')
    this.name = 'ResponseFormatError'
  }
}

/** 성공 응답도 실행 시점의 스키마 검사 후 사용합니다. */
export async function requestJson<Schema extends z.ZodType>(
  url: string,
  schema: Schema,
  options?: RequestInit
): Promise<z.output<Schema>> {
  const response = await request(url, options)
  const json: unknown = await response.json().catch(() => {
    throw new ResponseFormatError()
  })
  const result = schema.safeParse(json)
  if (!result.success) throw new ResponseFormatError()
  return result.data
}
