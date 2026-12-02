'use client'

import { Form } from '@/common/components/form/form'
import { FormServerError } from '@/common/components/form/form-field'
import { useSchemaForm } from '@/common/components/form/use-schema-form'
import Button from '@mui/material/Button'
import { FormSelectField } from '@/common/components/form/form-select-field'
import { FormTextField } from '@/common/components/form/form-text-field'
import { filterSchema, type Filters } from '../model'
import { useAdminConditions } from '../hooks/use-admin-conditions'
import { AdminConditionLink } from './admin-condition-link'
import { loadConditions } from '../search-params'
import { visibilityOptions } from '../visibility'

const authorOptions = [
  { value: 'all', label: '전체' },
  { value: 'assigned', label: '지정됨' },
  { value: 'unassigned', label: '미지정' }
] as const

/** URL의 검색 조건을 폼에 반영하고 제출 시 첫 페이지로 이동합니다. */
export function AdminSearchForm() {
  const { conditions, refreshConditions } = useAdminConditions()
  const form = useSchemaForm<Filters>(filterSchema, {
    values: { q: conditions.q, author: conditions.author, visibility: conditions.visibility }
  })

  return (
    <Form
      form={form}
      role="search"
      onSubmit={(filters) => refreshConditions({ ...conditions, ...filters, page: 1 })}
      className="my-5 flex flex-wrap items-center gap-2"
    >
      <FormTextField<Filters>
        name="q"
        id="admin-search"
        label="제목 검색"
        type="search"
        size="small"
        sx={{ flex: '1 1 12rem', minWidth: 0 }}
      />
      <FormSelectField<Filters> name="author" label="작성자" size="small" options={authorOptions} />
      <FormSelectField<Filters>
        name="visibility"
        label="공개 상태"
        size="small"
        options={visibilityOptions}
      />
      <Button type="submit" variant="contained" disabled={!form.formState.isReady}>
        검색
      </Button>
      {(conditions.q || conditions.author !== 'all' || conditions.visibility !== 'all') && (
        <Button
          component={AdminConditionLink}
          nativeButton={false}
          role="link"
          conditions={loadConditions({})}
        >
          초기화
        </Button>
      )}
      <FormServerError />
    </Form>
  )
}
