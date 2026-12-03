import type { ComponentProps } from 'react'
import { cn } from '@/common/lib/utils'

/** 헤더·본문·하단 동작을 조합하는 업무 독립적인 카드입니다. */
export function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card"
      className={cn(
        'min-w-0 rounded-2xl border border-border bg-background text-foreground shadow-sm',
        className
      )}
      {...props}
    />
  )
}
export function CardHeader({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div data-slot="card-header" className={cn('grid gap-2 p-6 sm:p-8', className)} {...props} />
  )
}
export function CardContent({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-content"
      className={cn('px-6 pb-6 sm:px-8 sm:pb-8', className)}
      {...props}
    />
  )
}
export function CardFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        'flex flex-wrap items-center gap-3 border-t border-border px-6 py-5 sm:px-8',
        className
      )}
      {...props}
    />
  )
}
