import type { ReactNode } from 'react'
import Paper from '@mui/material/Paper'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell, { type TableCellProps } from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'

export type TableColumn<Row> = {
  id: string
  header: ReactNode
  cell: (row: Row) => ReactNode
  sortDirection?: TableCellProps['sortDirection']
  sx?: TableCellProps['sx']
}

/** 업무 타입·주소·정렬 규칙 없이 행과 열의 표시만 담당합니다. */
export function DataTable<Row>({
  rows,
  columns,
  rowKey,
  label,
  minWidth = 420
}: {
  rows: Row[]
  columns: TableColumn<Row>[]
  rowKey: (row: Row) => string
  label: string
  minWidth?: number
}) {
  return (
    <TableContainer
      component={Paper}
      variant="outlined"
      role="region"
      aria-label={label}
      tabIndex={0}
    >
      <Table size="small" sx={{ minWidth, '& td, & th': { py: 1.25 } }}>
        <TableHead sx={{ bgcolor: 'action.hover' }}>
          <TableRow>
            {columns.map((column) => (
              <TableCell
                key={column.id}
                scope="col"
                sortDirection={column.sortDirection}
                sx={column.sx}
              >
                {column.header}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={rowKey(row)} hover>
              {columns.map((column) => (
                <TableCell key={column.id} sx={column.sx}>
                  {column.cell(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
