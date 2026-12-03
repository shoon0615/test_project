'use client'

import { Layers3, ShieldCheck, FileText, History, ArrowRight } from 'lucide-react'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Alert from '@mui/material/Alert'
import { useFormStatus } from 'react-dom'
import { paths } from '@/config/paths'

function LoginSubmit() {
  const { pending } = useFormStatus()
  return (
    <Button
      type="submit"
      variant="contained"
      size="large"
      fullWidth
      disabled={pending}
      endIcon={<ArrowRight className="size-4" />}
    >
      {pending ? '확인 중…' : '로그인'}
    </Button>
  )
}

export function AdminLoginView({ failed }: { failed: boolean }) {
  return (
    <div className="min-h-svh bg-white text-[#1c252e] lg:grid lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)]">
      <aside
        aria-label="관리자 로그인 안내"
        className="relative hidden flex-col justify-between overflow-hidden bg-[#f1f6f5] p-12 lg:flex xl:p-16"
      >
        <div className="flex items-center gap-3 text-lg font-extrabold">
          <Layers3 className="size-8 text-emerald-700" aria-hidden="true" />
          BOARD ADMIN
        </div>
        <div className="relative z-10 mx-auto w-full max-w-md py-16">
          <p className="mb-5 text-xs font-bold tracking-[.22em] text-emerald-700">
            CONTENT WORKSPACE
          </p>
          <h2 className="text-4xl leading-tight font-extrabold tracking-tight">
            더 명확하게,
            <br />더 안전하게 관리하세요.
          </h2>
          <p className="mt-5 text-sm leading-7 text-slate-500">
            게시글의 공개 상태부터 운영 이력까지.
            <br />
            필요한 작업에 집중할 수 있는 관리자 공간입니다.
          </p>
          <div className="mt-10 space-y-3">
            {[
              {
                Icon: FileText,
                title: '게시글 조회',
                description: '검색·필터·정렬로 필요한 글을 빠르게'
              },
              {
                Icon: ShieldCheck,
                title: '공개 상태 관리',
                description: '사유와 함께 숨김·복구를 안전하게'
              },
              {
                Icon: History,
                title: '운영 기록',
                description: '누가, 언제, 왜 처리했는지 명확하게'
              }
            ].map(({ Icon, title, description }) => (
              <div
                key={title}
                className="flex items-center gap-4 rounded-2xl border border-white bg-white/75 p-5"
              >
                <span className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-bold">{title}</p>
                  <p className="mt-1 text-xs text-slate-500">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-slate-500">인증된 관리자만 접근할 수 있습니다.</p>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-28 -bottom-28 size-96 rounded-full border-[70px] border-emerald-100/50"
        />
      </aside>
      <main className="flex min-h-svh flex-col px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-2 font-bold lg:invisible">
            <Layers3 className="size-6 text-emerald-700" aria-hidden="true" />
            BOARD ADMIN
          </span>
          <span className="text-xs text-slate-500">관리자 전용</span>
        </div>
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-16">
          <div className="mb-8">
            <div className="mb-5 inline-flex rounded-2xl bg-emerald-50 p-3 text-emerald-700">
              <ShieldCheck aria-hidden="true" className="size-7" />
            </div>
            <h1>관리자 로그인</h1>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              관리자 계정으로 워크스페이스에 접속하세요.
            </p>
          </div>
          <form action={paths.api.adminSession} method="post" className="grid gap-5">
            {failed && (
              <Alert severity="error" role="alert">
                아이디 또는 비밀번호를 확인해 주세요.
              </Alert>
            )}
            <TextField
              label="관리자 아이디"
              name="username"
              autoComplete="username"
              required
              fullWidth
            />
            <TextField
              label="비밀번호"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              fullWidth
            />
            <LoginSubmit />
          </form>
          <p className="mt-6 text-xs leading-6 text-slate-500">
            일반 회원 계정으로는 관리자 기능을 사용할 수 없습니다.
            <br />
            접근 권한이 필요한 경우 운영 담당자에게 문의해 주세요.
          </p>
        </div>
        <p className="text-center text-xs text-slate-400">BOARD · ADMIN WORKSPACE</p>
      </main>
    </div>
  )
}
