'use client'

import { Suspense, useImperativeHandle, useRef, type ReactNode, type Ref } from 'react'
import { QueryErrorResetBoundary } from '@tanstack/react-query'
import { ErrorBoundary } from 'react-error-boundary'
import { isAccessError } from '@/common/lib/http-client'
import { Button } from '@/common/components/ui/button'
import { LoadingState } from './loading-state'

export type QueryBoundaryRef = { reset: () => void }

type Props = {
  children: ReactNode
  ref?: Ref<QueryBoundaryRef>
  resetKeys?: unknown[]
  loadingFallback?: ReactNode
  errorMessage?: string
  shouldRethrow?: (error: unknown) => boolean
}

/** 복구는 이 영역의 React/Query 경계에만 적용하며 업무 오류의 처리 위치는 호출자가 정합니다. */
export function QueryBoundary({
  children,
  ref,
  resetKeys,
  loadingFallback = <LoadingState />,
  errorMessage = '화면을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.',
  shouldRethrow = isAccessError
}: Props) {
  const boundary = useRef<ErrorBoundary>(null)
  // 외부에는 복구 동작만 공개해 사용하는 메뉴가 경계 라이브러리의 내부 상태에 의존하지 않게 합니다.
  useImperativeHandle(ref, () => ({ reset: () => boundary.current?.resetErrorBoundary() }), [])
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary
          ref={boundary}
          onReset={reset}
          resetKeys={resetKeys}
          fallbackRender={({ error, resetErrorBoundary }) => {
            if (shouldRethrow?.(error)) throw error
            return (
              <div role="alert" className="mb-4 rounded-lg bg-red-50 p-4">
                <p className="text-sm text-destructive">{errorMessage}</p>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-2"
                  onClick={() => resetErrorBoundary()}
                >
                  다시 시도
                </Button>
              </div>
            )
          }}
        >
          <Suspense fallback={loadingFallback}>{children}</Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  )
}
