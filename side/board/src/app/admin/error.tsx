'use client'
import { paths } from '@/config/paths'

import { ErrorState, type RouteErrorProps } from '@/common/components/feedback/error-state'

export default function AdminError({ retry }: RouteErrorProps) {
  return <ErrorState retry={retry} href={paths.admin.root} />
}
