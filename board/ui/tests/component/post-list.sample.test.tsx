import { expect, test } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw/http'
import { createQueryClient } from '@/common/lib/query-client'
import { SamplePostList } from '@/features/sample-posts/components/sample-post-list'
import { apiServer } from '../support/api-server'
import { queryClients } from '../support/query-clients'

// 실제 공개 API와 같은 모양입니다. 가짜 데이터는 테스트 파일 안에만 둡니다.
const posts = [
  { id: 'sample-1', title: '첫 게시글', content: '본문', createdAt: '2026-12-03T00:00:00.000Z' }
]
const postsUrl = 'http://localhost:3000/api/posts'

function renderSample() {
  // 테스트마다 캐시를 분리하고 자동 재시도를 꺼서 사용자의 재시도를 확인합니다.
  const client = createQueryClient({ queries: { retry: false, gcTime: Infinity } })
  queryClients.add(client)
  return render(
    <QueryClientProvider client={client}>
      <SamplePostList />
    </QueryClientProvider>
  )
}

test('샘플: API가 반환한 게시글 제목을 표시한다', async () => {
  // 준비: HTTP 응답만 바꾸고 컴포넌트와 API 함수는 실제 코드를 사용합니다.
  apiServer.use(http.get(postsUrl, () => HttpResponse.json(posts)))

  // 실행 → 확인: 비동기 화면은 findBy로 결과가 나타날 때까지 기다립니다.
  renderSample()
  expect((await screen.findByRole('listitem')).textContent).toBe('첫 게시글')
})

test('샘플: 게시글이 없으면 빈 목록 안내를 표시한다', async () => {
  apiServer.use(http.get(postsUrl, () => HttpResponse.json([])))

  renderSample()
  expect(await screen.findByText('게시글이 없습니다.')).toBeDefined()
  expect(screen.queryByRole('list')).toBeNull()
})

test('샘플: API 실패 후 다시 시도하면 목록이 복구된다', async () => {
  apiServer.use(
    http.get(postsUrl, () => HttpResponse.json({ error: '일시 오류' }, { status: 503 }))
  )
  const user = userEvent.setup()
  renderSample()
  await screen.findByRole('alert')

  // 복구된 서버를 가정한 뒤 실제 사용자가 누르는 버튼으로 재요청합니다.
  apiServer.use(http.get(postsUrl, () => HttpResponse.json(posts)))
  await user.click(screen.getByRole('button', { name: '다시 시도' }))

  expect((await screen.findByRole('listitem')).textContent).toBe('첫 게시글')
  expect(screen.queryByRole('alert')).toBeNull()
})
