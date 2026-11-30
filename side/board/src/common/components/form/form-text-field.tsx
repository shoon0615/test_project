'use client'

import TextField, { type TextFieldProps } from '@mui/material/TextField'
import { useController, useFormContext, type FieldPath, type FieldValues } from 'react-hook-form'

type Props<Values extends FieldValues> = Omit<TextFieldProps, 'name' | 'value' | 'onChange'> & {
  name: FieldPath<Values>
}

/** FormProvider 안에서 텍스트 입력과 검증 오류를 연결합니다. */
export function FormTextField<Values extends FieldValues>({ name, ...props }: Props<Values>) {
  const { control } = useFormContext<Values>()
  const { field, fieldState } = useController({ name, control })
  const { ref, ...input } = field
  return (
    <TextField
      {...props}
      {...input}
      inputRef={ref}
      error={!!fieldState.error}
      helperText={fieldState.error?.message ?? props.helperText}
    />
  )
}
