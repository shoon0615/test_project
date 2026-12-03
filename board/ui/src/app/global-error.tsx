'use client'

import { ErrorState, type RouteErrorProps } from '@/common/components/feedback/error-state'

export default function GlobalError({ retry }: RouteErrorProps) {
  return (
    <html lang="ko">
      <body>
        <ErrorState retry={retry} />
      </body>
    </html>
  )
}
