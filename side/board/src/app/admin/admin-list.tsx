'use client'

import Link from 'next/link'
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Paper from '@mui/material/Paper'
import Pagination from '@mui/material/Pagination'
import PaginationItem from '@mui/material/PaginationItem'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { createTheme, ThemeProvider } from '@mui/material/styles'

type Row = { id: string; title: string; author: string; createdAt: string; dateLabel: string }
type Props = { rows: Row[]; query: string; page: number; totalPages: number; total: number }

const theme = createTheme({
  typography: { fontFamily: 'system-ui, sans-serif' },
  palette: { primary: { main: '#14584b' } },
})

function pageHref(query: string, page: number) {
  const params = new URLSearchParams()
  if (query) params.set('q', query)
  if (page > 1) params.set('page', String(page))
  return params.size ? '/admin?' + params : '/admin'
}

const navigationLabels = {
  first: '첫 페이지',
  previous: '이전 페이지',
  next: '다음 페이지',
  last: '마지막 페이지',
  'start-ellipsis': '생략된 페이지',
  'end-ellipsis': '생략된 페이지',
}

export function AdminList({ rows, query, page, totalPages, total }: Props) {
  return (
    <AppRouterCacheProvider>
      <ThemeProvider theme={theme}>
        <Paper component="main" variant="outlined" sx={{ width: 'min(100% - 2rem, 64rem)', mx: 'auto', my: { xs: 2, sm: 5 }, p: { xs: 2, sm: 4 }, borderRadius: 3 }}>
          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1.5 }}>
            <Box>
              <Typography component="h1" variant="h5" sx={{ fontWeight: 700 }}>관리자 게시글 목록</Typography>
              <Typography color="text.secondary" variant="body2">개발용 미리보기 · 읽기 전용</Typography>
            </Box>
            <Button component={Link} href="/" variant="outlined">사용자 게시판</Button>
          </Stack>
          <Box component="form" action="/admin" method="get" role="search" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, my: 2.5 }}>
            <TextField key={query} id="admin-search" name="q" label="제목 검색" type="search" defaultValue={query} size="small" sx={{ flex: '1 1 12rem', minWidth: 0 }} />
            <Button type="submit" variant="contained">검색</Button>
            {query && <Button component={Link} href="/admin">초기화</Button>}
          </Box>
          <Typography color="text.secondary" variant="body2" sx={{ mb: 1.5 }}>
            {total > 0 ? `${query ? '검색 결과' : '전체 게시글'} ${total}개`
              : query ? '검색 결과가 없습니다.' : '게시글이 없습니다.'}
          </Typography>
          {rows.length > 0 && (
            <TableContainer component={Paper} variant="outlined" role="region" aria-label="게시글 목록" tabIndex={0}>
              <Table size="small" sx={{ minWidth: 420, '& td, & th': { py: 1.25 } }}>
                <TableHead sx={{ bgcolor: '#f3f6f5' }}>
                  <TableRow><TableCell scope="col">제목</TableCell><TableCell scope="col">작성자</TableCell><TableCell scope="col">작성일</TableCell></TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.id} hover>
                      <TableCell sx={{ width: '54%', overflowWrap: 'anywhere' }}><Link href={`/posts/${encodeURIComponent(row.id)}`}>{row.title}</Link></TableCell>
                      <TableCell sx={{ overflowWrap: 'anywhere' }}>{row.author}</TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}><time dateTime={row.createdAt}>{row.dateLabel}</time></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
          {totalPages > 1 && (
            <Stack sx={{ alignItems: 'center', gap: 0.5, mt: 2.5 }}>
              <Pagination
                aria-label="관리자 게시글 페이지"
                count={totalPages}
                page={page}
                showFirstButton
                showLastButton
                boundaryCount={2}
                siblingCount={0}
                size="small"
                color="primary"
                getItemAriaLabel={(type, number) => type === 'page' ? `${number}페이지` : navigationLabels[type]}
                renderItem={(item) => {
                  if (item.type === 'page' && totalPages >= 8 && (page === 1 || page === totalPages)
                    && item.page != null && item.page > 2 && item.page < totalPages - 1) {
                    return null
                  }
                  if (item.disabled || item.page == null) return <PaginationItem {...item} />
                  return <PaginationItem {...item} component={Link} href={pageHref(query, item.page)} prefetch={false} />
                }}
                sx={{ '& .MuiPagination-ul': { justifyContent: 'center' }, '& .MuiPagination-ul > li': { border: 0, p: 0 }, '& .MuiPagination-ul > li:empty': { display: 'none' } }}
              />
              <Typography variant="caption" color="text.secondary">{`${page} / ${totalPages} 페이지`}</Typography>
            </Stack>
          )}
        </Paper>
      </ThemeProvider>
    </AppRouterCacheProvider>
  )
}
