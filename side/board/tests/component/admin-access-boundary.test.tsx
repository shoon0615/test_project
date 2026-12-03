import { expect, test } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ErrorBoundary } from 'react-error-boundary'
import { useMutation } from '@tanstack/react-query'
import { HttpError } from '@/common/lib/http-client'
import { QueryProvider } from '@/common/components/providers/query-provider'
import {
  AdminAccessBoundary,
  adminQueryDefaults
} from '@/features/auth/components/admin-access-boundary'

function FailedMenu({ status }: { status: number }): never {
  throw new HttpError(status, '접근 실패')
}

test.each([401, 403])(
  '인증 오류 %s 뒤 다른 메뉴로 바뀌어도 보호 콘텐츠를 다시 열지 않는다',
  async (status) => {
    const { rerender } = render(
      <AdminAccessBoundary>
        <FailedMenu status={status} />
      </AdminAccessBoundary>
    )
    await screen.findByRole('link', { name: '관리자 로그인' })
    rerender(
      <AdminAccessBoundary>
        <p>다른 메뉴의 캐시 내용</p>
      </AdminAccessBoundary>
    )
    expect(screen.queryByText('다른 메뉴의 캐시 내용')).toBeNull()
    expect(screen.getByRole('link', { name: '관리자 로그인' }).getAttribute('href')).toBe(
      '/admin/login'
    )
  }
)

test('인증과 무관한 오류는 로그인 안내로 바꾸지 않고 상위 경계로 전달한다', async () => {
  render(
    <ErrorBoundary fallback={<p role="alert">상위 오류</p>}>
      <AdminAccessBoundary>
        <FailedMenu status={503} />
      </AdminAccessBoundary>
    </ErrorBoundary>
  )
  expect((await screen.findByRole('alert')).textContent).toBe('상위 오류')
  expect(screen.queryByRole('link', { name: '관리자 로그인' })).toBeNull()
})

// 실제 Mutation과 Provider 기본 정책을 연결해 메뉴별 중복 설정 없이 보호되는지 확인합니다.

function MutationMenu({ status }: { status: number }) {
  const mutation = useMutation({
    mutationFn: async () => {
      throw new HttpError(status, '저장 실패')
    }
  })
  return (
    <section>
      <p>보호된 상세 내용</p>
      <button onClick={() => mutation.mutate()}>운영 저장</button>
      {mutation.error && <p role="alert">저장 오류 {status}</p>}
    </section>
  )
}

test.each([401, 403])(
  '공유 Provider는 저장 인증 오류 %s도 보호 경계로 전달한다',
  async (status) => {
    render(
      <QueryProvider
        defaultOptions={{
          ...adminQueryDefaults,
          mutations: { ...adminQueryDefaults.mutations, gcTime: Infinity }
        }}
      >
        <AdminAccessBoundary>
          <MutationMenu status={status} />
        </AdminAccessBoundary>
      </QueryProvider>
    )
    await userEvent.setup().click(screen.getByRole('button', { name: '운영 저장' }))
    await screen.findByRole('link', { name: '관리자 로그인' })
    expect(screen.queryByText('보호된 상세 내용')).toBeNull()
  }
)

test.each([409, 503])(
  '저장 오류 %s는 인증 화면으로 바꾸지 않고 폼에서 처리한다',
  async (status) => {
    render(
      <QueryProvider
        defaultOptions={{
          ...adminQueryDefaults,
          mutations: { ...adminQueryDefaults.mutations, gcTime: Infinity }
        }}
      >
        <AdminAccessBoundary>
          <MutationMenu status={status} />
        </AdminAccessBoundary>
      </QueryProvider>
    )
    await userEvent.setup().click(screen.getByRole('button', { name: '운영 저장' }))
    expect((await screen.findByRole('alert')).textContent).toBe(`저장 오류 ${status}`)
    expect(screen.getByText('보호된 상세 내용')).not.toBeNull()
    expect(screen.queryByRole('link', { name: '관리자 로그인' })).toBeNull()
  }
)
