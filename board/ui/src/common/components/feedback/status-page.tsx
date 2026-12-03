import type { ReactNode } from 'react'
import { FileQuestion, TriangleAlert } from 'lucide-react'
import { Button } from '@/common/components/ui/button'

export function StatusPage({
  title,
  description,
  href,
  linkLabel,
  code = '404',
  actions
}: {
  title: string
  description: ReactNode
  href: string
  linkLabel: string
  code?: string
  actions?: ReactNode
}) {
  const Icon = code === '404' ? FileQuestion : TriangleAlert
  return (
    <main className="status-page">
      <div
        aria-hidden="true"
        className="relative flex h-44 w-64 items-center justify-center rounded-[3rem] bg-primary/5"
      >
        <span className="text-8xl font-black tracking-tighter text-primary/15">{code}</span>
        <Icon className="absolute size-14 text-primary" strokeWidth={1.4} />
      </div>
      <div className="space-y-3">
        <h1>{title}</h1>
        <div className="text-sm leading-7 text-muted-foreground">{description}</div>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        {actions}
        <Button asChild variant={actions ? 'outline' : 'default'}>
          <a href={href}>{linkLabel}</a>
        </Button>
      </div>
    </main>
  )
}
