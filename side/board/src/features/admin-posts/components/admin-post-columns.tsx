import TableSortLabel from '@mui/material/TableSortLabel'
import { IntentLink } from '@/common/components/navigation/intent-link'
import type { TableColumn } from '@/common/components/table/data-table'
import { paths } from '@/config/paths'
import type { Conditions, Row } from '../model'
import { AdminConditionLink } from './admin-condition-link'

const fields = [
  { field: 'title', label: '제목' },
  { field: 'author', label: '작성자' },
  { field: 'createdAt', label: '작성일' }
] as const

/** 게시판 전용 열·셀·정렬 조건은 공통 표 밖에서 구성합니다. */
export function adminPostColumns(conditions: Conditions): TableColumn<Row>[] {
  return fields.map(({ field, label }) => ({
    id: field,
    sortDirection: conditions.sort === field ? conditions.order : false,
    header: (
      <TableSortLabel
        component={AdminConditionLink}
        nativeButton={false}
        conditions={{
          ...conditions,
          sort: field,
          order: conditions.sort === field && conditions.order === 'asc' ? 'desc' : 'asc',
          page: 1
        }}
        active={conditions.sort === field}
        direction={conditions.sort === field ? conditions.order : 'asc'}
      >
        {label}
      </TableSortLabel>
    ),
    sx:
      field === 'title'
        ? { width: '54%', overflowWrap: 'anywhere' }
        : field === 'author'
          ? { overflowWrap: 'anywhere' }
          : { whiteSpace: 'nowrap' },
    cell: (row) =>
      field === 'title' ? (
        <IntentLink href={paths.admin.post(row.id)}>{row.title}</IntentLink>
      ) : field === 'author' ? (
        row.author
      ) : (
        <time dateTime={row.createdAt}>{row.dateLabel}</time>
      )
  }))
}
