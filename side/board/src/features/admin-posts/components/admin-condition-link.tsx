'use client'

import { useQueryClient } from '@tanstack/react-query'
import type { ComponentProps } from 'react'
import { useAdminConditions } from '../hooks/use-admin-conditions'
import { adminPostsOptions } from '../queries'
import { conditionsUrl } from '../search-params'
import type { Conditions } from '../model'

type Props = Omit<ComponentProps<'a'>, 'href'> & { conditions: Conditions }

/** 일반 클릭은 nuqs로 처리하고 새 탭·보조 키와 자바스크립트 없는 링크는 유지합니다. */
export function AdminConditionLink({
  conditions,
  onClick,
  onMouseEnter,
  onFocus,
  ...props
}: Props) {
  const client = useQueryClient()
  const { refreshConditions } = useAdminConditions()
  const prefetch = () => {
    void client.prefetchQuery(adminPostsOptions(conditions))
  }
  return (
    <a
      {...props}
      href={conditionsUrl(conditions)}
      onMouseEnter={(event) => {
        prefetch()
        onMouseEnter?.(event)
      }}
      onFocus={(event) => {
        prefetch()
        onFocus?.(event)
      }}
      onClick={(event) => {
        onClick?.(event)
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          props.target === '_blank'
        )
          return
        event.preventDefault()
        void refreshConditions(conditions)
      }}
    />
  )
}
