'use client'

import { useRef, type ComponentProps } from 'react'
import {
  FormProvider,
  type FieldValues,
  type SubmitHandler,
  type UseFormReturn
} from 'react-hook-form'
import { errorMessage } from '@/common/lib/http-client'

type Props<Values extends FieldValues> = Omit<ComponentProps<'form'>, 'onSubmit'> & {
  form: UseFormReturn<Values>
  onSubmit: SubmitHandler<Values>
}

/** 검증·이중 제출 차단·서버 오류 연결을 FO/BO에서 함께 사용합니다. */
export function Form<Values extends FieldValues>({
  form,
  onSubmit,
  children,
  ...props
}: Props<Values>) {
  const pending = useRef(false)
  return (
    <FormProvider {...form}>
      <form
        {...props}
        noValidate
        onSubmit={async (event) => {
          event.preventDefault()
          if (pending.current) return
          pending.current = true
          form.clearErrors('root.server')
          try {
            await form.handleSubmit(async (values) => {
              try {
                await onSubmit(values)
              } catch (error) {
                form.setError('root.server', { message: errorMessage(error) })
              }
            })(event)
          } finally {
            pending.current = false
          }
        }}
      >
        {children}
      </form>
    </FormProvider>
  )
}
