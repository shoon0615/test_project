'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { loginFormSchema, signupSchema, type SignupInput } from '@/features/auth/model'
import { errorMessage } from '@/common/lib/http-client'
import { submitCredentials } from '../api'
import { Button } from '@/common/components/ui/button'
import { Input } from '@/common/components/ui/input'
import { Label } from '@/common/components/ui/label'

export function AccountForm({ action }: { action: 'login' | 'signup' }) {
  const router = useRouter()
  const isSignup = action === 'signup'
  const title = isSignup ? '회원가입' : '로그인'
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(isSignup ? signupSchema : loginFormSchema),
    defaultValues: { username: '', password: '', displayName: '' }
  })

  async function submit(credentials: SignupInput) {
    try {
      await submitCredentials(action, credentials)
      router.replace('/')
      router.refresh()
    } catch (error) {
      setError('root.server', { message: errorMessage(error) })
    }
  }

  return (
    <main>
      <h1>{title}</h1>
      <form
        method="post"
        className="mt-5 grid max-w-sm gap-3"
        onSubmit={handleSubmit(submit)}
        noValidate
      >
        <div className="grid gap-2">
          <Label htmlFor="account-username">아이디</Label>
          <Input
            id="account-username"
            autoComplete="username"
            required
            readOnly={isSubmitting}
            aria-invalid={Boolean(errors.username)}
            aria-describedby={errors.username ? 'username-error' : undefined}
            {...register('username')}
          />
          {errors.username && (
            <p className="text-sm text-destructive" id="username-error">
              {errors.username.message}
            </p>
          )}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="account-password">비밀번호</Label>
          <Input
            id="account-password"
            type="password"
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            required
            readOnly={isSubmitting}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'password-error' : undefined}
            {...register('password')}
          />
          {errors.password && (
            <p className="text-sm text-destructive" id="password-error">
              {errors.password.message}
            </p>
          )}
        </div>
        {isSignup && (
          <div className="grid gap-2">
            <Label htmlFor="account-display-name">표시 이름</Label>
            <Input
              id="account-display-name"
              autoComplete="nickname"
              required
              readOnly={isSubmitting}
              aria-invalid={Boolean(errors.displayName)}
              aria-describedby={errors.displayName ? 'display-name-error' : undefined}
              {...register('displayName')}
            />
            {errors.displayName && (
              <p className="text-sm text-destructive" id="display-name-error">
                {errors.displayName.message}
              </p>
            )}
          </div>
        )}
        {errors.root?.server && (
          <p role="alert" className="text-sm text-destructive">
            {errors.root.server.message}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={isSubmitting}>
            {title}
          </Button>
          <Button asChild variant="outline">
            <Link href="/">목록으로</Link>
          </Button>
        </div>
      </form>
      <Button asChild variant="link" className="mt-3 px-0">
        <Link href={isSignup ? '/login' : '/signup'}>{isSignup ? '로그인' : '회원가입'}</Link>
      </Button>
    </main>
  )
}
