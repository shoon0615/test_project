import Paper from '@mui/material/Paper'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TableSortLabel from '@mui/material/TableSortLabel'
import { IntentLink } from '@/common/components/navigation/intent-link'
import { AdminConditionLink } from './admin-condition-link'
import type { Conditions, Row } from '../model'

const columns = [
  { field: 'title', label: '제목' },
  { field: 'author', label: '작성자' },
  { field: 'createdAt', label: '작성일' }
] as const

export function AdminPostTable({ rows, conditions }: { rows: Row[]; conditions: Conditions }) {
  return (
    <TableContainer
      component={Paper}
      variant="outlined"
      role="region"
      aria-label="게시글 목록"
      tabIndex={0}
    >
      <Table size="small" sx={{ minWidth: 420, '& td, & th': { py: 1.25 } }}>
        <TableHead sx={{ bgcolor: 'action.hover' }}>
          <TableRow>
            {columns.map(({ field, label }) => (
              <TableCell
                key={field}
                scope="col"
                sortDirection={conditions.sort === field ? conditions.order : false}
              >
                <TableSortLabel
                  component={AdminConditionLink}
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
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id} hover>
              <TableCell sx={{ width: '54%', overflowWrap: 'anywhere' }}>
                <IntentLink href={`/admin/posts/${encodeURIComponent(row.id)}`}>
                  {row.title}
                </IntentLink>
              </TableCell>
              <TableCell sx={{ overflowWrap: 'anywhere' }}>{row.author}</TableCell>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>
                <time dateTime={row.createdAt}>{row.dateLabel}</time>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
