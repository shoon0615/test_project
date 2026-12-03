import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/common/lib/utils'

export function PageShell({ className, ...props }: ComponentProps<'main'>) {
  return <main className={cn('site-page', className)} {...props} />
}

export function PageHeader({
  title,
  description,
  eyebrow,
  actions
}: {
  title: string
  description?: string
  eyebrow?: string
  actions?: ReactNode
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
      <div className="min-w-0 space-y-2">
        {eyebrow && (
          <p className="text-xs font-bold tracking-[.18em] text-primary uppercase">{eyebrow}</p>
        )}
        <h1>{title}</h1>
        {description && <p className="text-sm leading-6 text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}
