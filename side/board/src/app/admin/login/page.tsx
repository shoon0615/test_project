import { redirect } from 'next/navigation'
import { getAdminAccess } from '@/features/admin-posts/server/admin-access'

export const dynamic = 'force-dynamic'

export default async function AdminLoginPage({
  searchParams
}: {
  searchParams: Promise<{ error?: string }>
}) {
  if ((await getAdminAccess()) === 'allowed') redirect('/admin')
  const { error } = await searchParams
  return (
    <main>
      <h1>관리자 로그인</h1>
      <form action="/api/admin/session" method="post" className="mt-5 grid gap-4">
        <label>
          관리자 아이디
          <input
            name="username"
            autoComplete="username"
            required
            className="block w-full rounded border p-2"
          />
        </label>
        <label>
          비밀번호
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="block w-full rounded border p-2"
          />
        </label>
        {error && <p role="alert">아이디 또는 비밀번호를 확인해 주세요.</p>}
        <button type="submit" className="rounded bg-primary p-2 text-primary-foreground">
          로그인
        </button>
      </form>
    </main>
  )
}
