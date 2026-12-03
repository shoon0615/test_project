import { expect, test } from 'vitest'
import { http, HttpResponse } from 'msw/http'
import { z } from 'zod'
import { HttpError, requestJson, ResponseFormatError } from '@/common/lib/http-client'
import { apiServer } from '../support/api-server'

const endpoint = 'http://localhost:3000/contract'
const schema = z.object({ total: z.number() })

test('HTTP 오류 상태와 메시지를 보존한다', async () => {
  apiServer.use(
    http.get(endpoint, () => HttpResponse.json({ error: '접근 거부' }, { status: 403 }))
  )
  await expect(requestJson(endpoint, schema)).rejects.toMatchObject({
    status: 403,
    message: '접근 거부'
  })
  await expect(requestJson(endpoint, schema)).rejects.toBeInstanceOf(HttpError)
})

test('200 응답이어도 JSON 계약이 다르면 거부한다', async () => {
  apiServer.use(http.get(endpoint, () => HttpResponse.json({ total: '잘못된 타입' })))
  await expect(requestJson(endpoint, schema)).rejects.toBeInstanceOf(ResponseFormatError)
})

test('공통 JSON 쓰기 옵션은 HTTP 메서드·한글 본문·Content-Type을 보존한다', async () => {
  const { jsonBody } = await import('@/common/lib/http-client')
  const received: unknown[] = []
  apiServer.use(
    http.put(endpoint, async ({ request }) => {
      received.push(request.method, request.headers.get('content-type'), await request.json())
      return HttpResponse.json({ total: 1 })
    })
  )
  const input = { title: '한글 "제목"', content: '본문\n둘째 줄' }
  await expect(requestJson(endpoint, schema, jsonBody('PUT', input))).resolves.toEqual({ total: 1 })
  expect(received).toEqual(['PUT', 'application/json', input])
})
