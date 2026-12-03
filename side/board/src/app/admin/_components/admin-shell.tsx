'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Button from '@mui/material/Button'
import { Layers3, PanelLeft, X, ShieldCheck, LogOut } from 'lucide-react'
import { paths } from '@/config/paths'
import { adminNavigation } from '@/config/navigation'
import { activeNavigation } from '@/common/lib/navigation'
import { cn } from '@/common/lib/utils'

/** 실제 존재하는 관리자 메뉴만 제공하는 반응형 셸입니다. 업무 화면은 children으로 조합합니다. */
export function AdminShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const current = activeNavigation(usePathname(), adminNavigation)
  const navigation = (
    <nav aria-label="관리자 메뉴" className="flex h-full flex-col gap-8 p-5">
      <Link
        href={paths.admin.root}
        onClick={() => setOpen(false)}
        className="flex items-center gap-3 px-2 py-4 text-lg font-extrabold tracking-tight"
      >
        <Layers3 className="size-7 text-emerald-700" aria-hidden="true" />
        BOARD<span className="text-xs font-medium text-slate-400">ADMIN</span>
      </Link>
      <div>
        <p className="mb-3 px-3 text-[11px] font-bold tracking-widest text-slate-400">MANAGEMENT</p>
        {adminNavigation.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            aria-current={current?.href === href ? 'page' : undefined}
            className={cn(
              'flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-bold',
              current?.href === href
                ? 'bg-emerald-50 text-emerald-800'
                : 'text-slate-600 hover:bg-slate-50'
            )}
          >
            <Icon aria-hidden="true" className="size-5" />
            {label}
          </Link>
        ))}
      </div>
      <div className="mt-auto rounded-xl bg-slate-50 p-4 text-xs leading-6 text-slate-500">
        <ShieldCheck className="mb-2 size-5 text-emerald-700" aria-hidden="true" />
        <p className="font-semibold text-slate-700">관리자 전용 공간</p>공개 상태와 처리 이력을
        안전하게 관리합니다.
      </div>
    </nav>
  )
  return (
    <div className="min-h-svh bg-[#f7f9fb] text-[#1c252e] lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <a
        href="#admin-main"
        className="sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:not-sr-only focus:rounded-lg focus:bg-white focus:p-3"
      >
        본문으로 건너뛰기
      </a>
      <aside className="sticky top-0 hidden h-svh border-r border-slate-100 bg-white lg:block">
        {navigation}
      </aside>
      <div className="min-w-0">
        <header className="flex h-20 items-center justify-between gap-3 border-b border-slate-100 bg-white/95 px-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <span className="lg:hidden">
              <IconButton aria-label="메뉴 열기" onClick={() => setOpen(true)}>
                <PanelLeft className="size-5" />
              </IconButton>
            </span>
            <p className="text-sm font-semibold">
              {current?.label ?? '관리자'}{' '}
              <span className="ml-2 hidden text-xs font-normal text-slate-400 sm:inline">
                관리자 워크스페이스
              </span>
            </p>
          </div>
          <form action={paths.api.adminSession} method="post">
            <input type="hidden" name="action" value="logout" />
            <Button type="submit" color="inherit" startIcon={<LogOut className="size-4" />}>
              로그아웃
            </Button>
          </form>
        </header>
        <div id="admin-main" tabIndex={-1} className="admin-content">
          {children}
        </div>
      </div>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        slotProps={{ paper: { sx: { width: 260, maxWidth: '90vw' } } }}
      >
        <div className="flex justify-end px-3 pt-3">
          <IconButton aria-label="메뉴 닫기" onClick={() => setOpen(false)}>
            <X className="size-5" />
          </IconButton>
        </div>
        {navigation}
      </Drawer>
    </div>
  )
}
