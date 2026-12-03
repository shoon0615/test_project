'use client'

import { useId, type ComponentProps, type ReactNode } from 'react'
import { useFormContext, type FieldPath, type FieldValues } from 'react-hook-form'
import { Input } from '@/common/components/ui/input'
import { Textarea } from '@/common/components/ui/textarea'
import { Label } from '@/common/components/ui/label'

type SharedProps<Values extends FieldValues> = {
  name: FieldPath<Values>
  label: string
  description?: string
}

type FieldProps<Values extends FieldValues> = SharedProps<Values> &
  (
    | { multiline?: false; inputProps?: ComponentProps<typeof Input> }
    | { multiline: true; inputProps?: ComponentProps<typeof Textarea> }
  )

/** HTML 입력은 register를 사용하고 라벨·설명·오류 ID를 자동으로 연결합니다. */
export function FormField<Values extends FieldValues>({
  name,
  label,
  description,
  ...props
}: FieldProps<Values>) {
  const id = useId()
  const { register, getFieldState, formState } = useFormContext<Values>()
  const { error } = getFieldState(name, formState)
  const describedBy =
    [description && `${id}-description`, error && `${id}-error`].filter(Boolean).join(' ') ||
    undefined
  const common = {
    ...register(name),
    id,
    readOnly: formState.isSubmitting,
    'aria-invalid': !!error,
    'aria-describedby': describedBy
  }
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {props.multiline ? (
        <Textarea {...props.inputProps} {...common} />
      ) : (
        <Input {...props.inputProps} {...common} />
      )}
      {description && (
        <p id={`${id}-description`} className="text-sm text-muted-foreground">
          {description}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error.message}
        </p>
      )}
    </div>
  )
}

export function FormServerError({ className }: { className?: string }) {
  const {
    formState: { errors }
  } = useFormContext()
  const message: ReactNode = errors.root?.server?.message
  return message ? (
    <p role="alert" className={className ?? 'text-sm text-destructive'}>
      {message}
    </p>
  ) : null
}
