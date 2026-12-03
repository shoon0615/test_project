'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, type FieldValues, type UseFormProps } from 'react-hook-form'
import type { z } from 'zod'

/** 동일한 입출력 타입의 폼 스키마와 RHF 설정을 연결합니다. */
export function useSchemaForm<Values extends FieldValues>(
  schema: z.ZodType<Values, Values>,
  options?: Omit<UseFormProps<Values>, 'resolver'>
) {
  return useForm<Values>({ ...options, resolver: zodResolver(schema) })
}
