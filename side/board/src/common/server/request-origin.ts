export function acceptsWriteOrigin(request: Request) {
  const site = request.headers.get('sec-fetch-site')
  if (site === 'cross-site' || site === 'same-site') return false

  const origin = request.headers.get('origin')
  if (!origin) return true
  const host = request.headers.get('host')
  try {
    const source = new URL(origin)
    return (source.protocol === 'http:' || source.protocol === 'https:') && source.host === host
  } catch {
    return false
  }
}

/** 배포 프록시가 전달한 프로토콜을 우선하는 기존 쿠키 정책을 함께 사용합니다. */
export function isSecureRequest(request: Request) {
  const protocol = request.headers.get('x-forwarded-proto') ?? new URL(request.url).protocol
  return protocol === 'https' || protocol === 'https:'
}
