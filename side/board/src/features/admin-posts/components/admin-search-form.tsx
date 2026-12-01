'use client'

import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import { FormSelectField } from '@/common/components/form/form-select-field'
import { FormTextField } from '@/common/components/form/form-text-field'
import { filterSchema, type Filters } from '../model'
import { useAdminConditions } from '../hooks/use-admin-conditions'
import { AdminConditionLink } from './admin-condition-link'
import { loadConditions } from '../search-params'

const authorOptions = [
  { value: 'all', label: '전체' },
  { value: 'assigned', label: '지정됨' },
  { value: 'unassigned', label: '미지정' }
] as const

/** URL의 검색 조건을 폼에 반영하고 제출 시 첫 페이지로 이동합니다. */
export function AdminSearchForm() {
  const { conditions, setConditions } = useAdminConditions()
  const form = useForm<Filters>({
    resolver: zodResolver(filterSchema),
    values: { q: conditions.q, author: conditions.author }
  })

  return (
    <FormProvider {...form}>
      <Box
        component="form"
        role="search"
        onSubmit={form.handleSubmit((filters) =>
          setConditions({ ...conditions, ...filters, page: 1 })
        )}
        sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, my: 2.5 }}
      >
        <FormTextField<Filters>
          name="q"
          id="admin-search"
          label="제목 검색"
          type="search"
          size="small"
          sx={{ flex: '1 1 12rem', minWidth: 0 }}
        />
        <FormSelectField<Filters>
          name="author"
          label="작성자"
          size="small"
          options={authorOptions}
        />
        <Button type="submit" variant="contained">
          검색
        </Button>
        {(conditions.q || conditions.author !== 'all') && (
          <Button
            component={AdminConditionLink}
            nativeButton={false}
            role="link"
            conditions={loadConditions({})}
          >
            초기화
          </Button>
        )}
      </Box>
    </FormProvider>
  )
}
