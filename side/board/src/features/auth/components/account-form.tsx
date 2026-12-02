'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { loginFormSchema, signupSchema, type SignupInput } from '@/domain/auth/model'
import { paths } from '@/config/paths'
import { Form } from '@/common/components/form/form'
import { FormField, FormServerError } from '@/common/components/form/form-field'
import { useSchemaForm } from '@/common/components/form/use-schema-form'
import { Button } from '@/common/components/ui/button'
import { login } from '../api/login'
import { signup } from '../api/signup'

export function AccountForm({ action }: { action: 'login' | 'signup' }) {
  const router = useRouter()
  const isSignup = action === 'signup'
  const title = isSignup ? '회원가입' : '로그인'
  const form = useSchemaForm(isSignup ? signupSchema : loginFormSchema, {
    defaultValues: { username: '', password: '', displayName: '' }
  })

  async function submit(credentials: SignupInput) {
    await (isSignup ? signup(credentials) : login(credentials))
    router.replace(paths.home)
    router.refresh()
  }

  return (
    <main>
      <h1>{title}</h1>
      <Form form={form} method="post" className="mt-5 grid max-w-sm gap-3" onSubmit={submit}>
        <FormField<SignupInput>
          name="username"
          label="아이디"
          inputProps={{ autoComplete: 'username', required: true }}
        />
        <FormField<SignupInput>
          name="password"
          label="비밀번호"
          inputProps={{
            type: 'password',
            autoComplete: isSignup ? 'new-password' : 'current-password',
            required: true
          }}
        />
        {isSignup && (
          <FormField<SignupInput>
            name="displayName"
            label="표시 이름"
            inputProps={{ autoComplete: 'nickname', required: true }}
          />
        )}
        <FormServerError />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {title}
          </Button>
          <Button asChild variant="outline">
            <Link href={paths.home}>목록으로</Link>
          </Button>
        </div>
      </Form>
      <Button asChild variant="link" className="mt-3 px-0">
        <Link href={isSignup ? paths.auth.login : paths.auth.signup}>
          {isSignup ? '로그인' : '회원가입'}
        </Link>
      </Button>
    </main>
  )
}
