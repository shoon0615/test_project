'use client'

import type { ReactNode } from 'react'
import type { DefaultOptions } from '@tanstack/react-query'
import { ErrorBoundary } from 'react-error-boundary'
import { isAccessError } from '@/common/lib/http-client'
import { paths } from '@/config/paths'

/** 보호 영역의 조회·저장 인증 오류 정책은 메뉴 hook마다 복사하지 않고 Provider에 주입합니다. */
export const adminQueryDefaults = {
  queries: { throwOnError: isAccessError },
  mutations: { throwOnError: isAccessError }
} satisfies DefaultOptions

/** 보호 레이아웃에서 한 번 감싸며 메뉴가 바뀌어도 재로그인 전까지 캐시를 다시 열지 않습니다. */
export function AdminAccessBoundary({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary
      fallbackRender={({ error }) => {
        if (!isAccessError(error)) throw error
        return (
          <main>
            <p role="alert">관리자 인증을 다시 확인해 주세요.</p>
            <a href={paths.admin.login()}>관리자 로그인</a>
          </main>
        )
      }}
    >
      {children}
    </ErrorBoundary>
  )
}
