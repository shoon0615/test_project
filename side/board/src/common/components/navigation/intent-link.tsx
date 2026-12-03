'use client'

import Link from 'next/link'
import { useState, type ComponentProps } from 'react'

/** 마우스 또는 키보드로 접근한 링크만 Next.js 경로를 미리 가져옵니다. */
export function IntentLink({ onMouseEnter, onFocus, ...props }: ComponentProps<typeof Link>) {
  const [active, setActive] = useState(false)
  return (
    <Link
      {...props}
      prefetch={active}
      onMouseEnter={(event) => {
        setActive(true)
        onMouseEnter?.(event)
      }}
      onFocus={(event) => {
        setActive(true)
        onFocus?.(event)
      }}
    />
  )
}
