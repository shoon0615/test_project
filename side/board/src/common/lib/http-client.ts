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
    throw new HttpError(response.status, result?.error ?? '요청을 처리하지 못했습니다.')
  }
  return response
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '요청을 처리하지 못했습니다.'
}
