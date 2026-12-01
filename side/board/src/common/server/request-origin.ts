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
