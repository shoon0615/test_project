import { expect, test } from 'vitest'
import { z } from 'zod'
import { readValidatedJson } from '@/common/server/read-json-input'
import { isSecureRequest } from '@/common/server/request-origin'

const options = { limit: 100, message: '이름을 확인해 주세요.' }
const schema = z.object({ name: z.string().trim().min(1) })
const request = (body: string) =>
  new Request('http://localhost/api/fixture', { method: 'POST', body })

test('검증된 변환 결과만 반환하고 정의하지 않은 속성은 제거한다', async () => {
  expect(
    await readValidatedJson(request('{"name":" 이름 ","role":"admin"}'), schema, options)
  ).toEqual({ ok: true, data: { name: '이름' } })
})
test.each([
  ['{', 400, 'JSON 형식을 확인해 주세요.'],
  ['{"name":" "}', 400, options.message],
  [JSON.stringify({ name: '가'.repeat(40) }), 413, '요청 데이터가 너무 큽니다.']
])('JSON·schema·바이트 제한 오류를 구분한다: %s', async (body, status, error) => {
  expect(await readValidatedJson(request(body), schema, options)).toEqual({
    ok: false,
    status,
    error
  })
})
test.each([
  ['https://example.com', undefined, true],
  ['http://example.com', undefined, false],
  ['http://example.com', 'https', true],
  ['http://example.com', 'https:', true],
  ['https://example.com', 'http', false]
])('URL %s · forwarded %s의 기존 secure 판단을 보존한다', (url, forwarded, expected) => {
  const headers = forwarded ? { 'x-forwarded-proto': forwarded } : undefined
  expect(isSecureRequest(new Request(url, { headers }))).toBe(expected)
})
