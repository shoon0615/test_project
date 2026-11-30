'use client'

import MenuItem from '@mui/material/MenuItem'
import TextField, { type TextFieldProps } from '@mui/material/TextField'
import { useController, useFormContext, type FieldPath, type FieldValues } from 'react-hook-form'

type Option = { value: string; label: string }
type Props<Values extends FieldValues> = Omit<
  TextFieldProps,
  'name' | 'value' | 'onChange' | 'select'
> & {
  name: FieldPath<Values>
  options: readonly Option[]
}

/** 선택지와 검증 상태를 받아 MUI 선택 필드를 렌더링합니다. */
export function FormSelectField<Values extends FieldValues>({
  name,
  options,
  ...props
}: Props<Values>) {
  const { control } = useFormContext<Values>()
  const { field, fieldState } = useController({ name, control })
  const { ref, ...input } = field
  return (
    <TextField
      {...props}
      {...input}
      inputRef={ref}
      select
      error={!!fieldState.error}
      helperText={fieldState.error?.message ?? props.helperText}
    >
      {options.map((option) => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </TextField>
  )
}
