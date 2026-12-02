import { DataTable } from '@/common/components/table/data-table'
import type { Conditions, Row } from '../model'
import { adminPostColumns } from './admin-post-columns'

export function AdminPostTable({ rows, conditions }: { rows: Row[]; conditions: Conditions }) {
  return (
    <DataTable
      rows={rows}
      columns={adminPostColumns(conditions)}
      rowKey={(row) => row.id}
      label="게시글 목록"
      minWidth={760}
    />
  )
}
