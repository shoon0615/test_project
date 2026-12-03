'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import { credentialsSchema, signupSchema, type SignupInput } from '@/domain/auth/model'
import { paths } from '@/config/paths'
import { Form } from '@/common/components/form/form'
import { FormField, FormServerError } from '@/common/components/form/form-field'
import { useSchemaForm } from '@/common/components/form/use-schema-form'
import { Button } from '@/common/components/ui/button'
import { login, signup } from '../api/auth'
import { Layers3, ArrowLeft } from 'lucide-react'
import { Card, CardHeader, CardContent, CardFooter } from '@/common/components/ui/card'

// 로그인도 공통 폼의 입력 모양을 유지합니다. 서버 로그인 계약은 credentialsSchema입니다.
const loginFormSchema = credentialsSchema.extend({ displayName: z.string() })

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
    <main className="auth-page">
      <Link href={paths.home} className="flex items-center gap-2 text-sm font-bold">
        <span className="rounded-xl bg-primary p-2.5 text-white">
          <Layers3 className="size-5" aria-hidden="true" />
        </span>
        BOARD COMMUNITY
      </Link>
      <Card className="w-full max-w-md">
        <CardHeader>
          <p className="text-xs font-semibold tracking-widest text-primary">
            {isSignup ? 'JOIN THE COMMUNITY' : 'WELCOME BACK'}
          </p>
          <h1>{title}</h1>
          <p className="text-sm leading-6 text-muted-foreground">
            {isSignup
              ? '계정을 만들고 여러분의 이야기를 나눠 보세요.'
              : '다시 만나 반갑습니다. 계정으로 로그인해 주세요.'}
          </p>
        </CardHeader>
        <CardContent>
          <Form form={form} method="post" className="grid gap-5" onSubmit={submit}>
            <FormField<SignupInput>
              name="username"
              label="아이디"
              description={isSignup ? '영문, 숫자, 밑줄, 하이픈 3~24자' : undefined}
              inputProps={{ autoComplete: 'username', required: true }}
            />
            <FormField<SignupInput>
              name="password"
              label="비밀번호"
              description={isSignup ? '12~128자로 안전하게 설정해 주세요.' : undefined}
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
            <div className="grid gap-3">
              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={form.formState.isSubmitting}
              >
                {form.formState.isSubmitting ? '처리 중…' : title}
              </Button>
            </div>
          </Form>
        </CardContent>
        <CardFooter className="justify-center text-sm">
          <span className="text-muted-foreground">
            {isSignup ? '이미 계정이 있으신가요?' : '처음 방문하셨나요?'}
          </span>
          <Button asChild variant="link" className="h-auto px-0">
            <Link href={isSignup ? paths.auth.login : paths.auth.signup}>
              {isSignup ? '로그인' : '회원가입'}
            </Link>
          </Button>
        </CardFooter>
      </Card>
      <Button asChild variant="ghost">
        <Link href={paths.home}>
          <ArrowLeft aria-hidden="true" />
          목록으로
        </Link>
      </Button>
    </main>
  )
}
