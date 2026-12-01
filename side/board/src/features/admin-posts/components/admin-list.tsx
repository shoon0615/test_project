'use client'

import Link from 'next/link'
import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter'
import Box from '@mui/material/Box'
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
import TableSortLabel from '@mui/material/TableSortLabel'
import Typography from '@mui/material/Typography'
import { createTheme, ThemeProvider } from '@mui/material/styles'
import { conditionsUrl, type Conditions, type Result } from '../query'
import { AdminSearchForm } from './admin-search-form'
import { useAdminPosts } from '../hooks/use-admin-posts'

type Props = { conditions: Conditions; initialResult: Result }

const theme = createTheme({
  typography: { fontFamily: 'system-ui, sans-serif' },
  palette: { primary: { main: '#14584b' } },
})

const navigationLabels = {
  first: '첫 페이지',
  previous: '이전 페이지',
  next: '다음 페이지',
  last: '마지막 페이지',
  'start-ellipsis': '생략된 페이지',
  'end-ellipsis': '생략된 페이지',
}

const columns = [
  { field: 'title', label: '제목' },
  { field: 'author', label: '작성자' },
  { field: 'createdAt', label: '작성일' },
] as const

export function AdminList(props: Props) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } }))
  return <QueryClientProvider client={client}><AdminListContent {...props} /></QueryClientProvider>
}

function AdminListContent({ conditions, initialResult }: Props) {
  const { data, isError } = useAdminPosts(conditions, initialResult)
  const { rows, page, totalPages, total } = data
  const query = conditions.q
  const sortHref = (sort: Conditions['sort']) => conditionsUrl({ ...conditions, sort, order: conditions.sort === sort && conditions.order === 'asc' ? 'desc' : 'asc', page: 1 })
  return (
    <AppRouterCacheProvider>
      <ThemeProvider theme={theme}>
        <Paper component="main" variant="outlined" sx={{ width: 'min(100% - 2rem, 64rem)', mx: 'auto', my: { xs: 2, sm: 5 }, p: { xs: 2, sm: 4 }, borderRadius: 3 }}>
          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1.5 }}>
            <Box>
              <Typography component="h1" variant="h5" sx={{ fontWeight: 700 }}>관리자 게시글 목록</Typography>
              <Typography color="text.secondary" variant="body2">관리자 전용 · 읽기 전용</Typography>
            </Box>
            <Box component="form" action="/api/admin/session" method="post"><input type="hidden" name="action" value="logout" /><button type="submit">로그아웃</button></Box>
          </Stack>
          <AdminSearchForm conditions={conditions} />
          {isError && <Typography color="error">목록을 갱신하지 못했습니다. 잠시 후 다시 시도해 주세요.</Typography>}
          <Typography color="text.secondary" variant="body2" sx={{ mb: 1.5 }}>
            {total > 0 ? `${query ? '검색 결과' : '전체 게시글'} ${total}개`
              : query ? '검색 결과가 없습니다.' : '게시글이 없습니다.'}
          </Typography>
          {rows.length > 0 && (
            <TableContainer component={Paper} variant="outlined" role="region" aria-label="게시글 목록" tabIndex={0}>
              <Table size="small" sx={{ minWidth: 420, '& td, & th': { py: 1.25 } }}>
                <TableHead sx={{ bgcolor: '#f3f6f5' }}>
                  <TableRow>{columns.map(({ field, label }) => (
                    <TableCell key={field} scope="col" sortDirection={conditions.sort === field ? conditions.order : false}>
                      <TableSortLabel component={Link} href={sortHref(field)} active={conditions.sort === field} direction={conditions.sort === field ? conditions.order : 'asc'}>{label}</TableSortLabel>
                    </TableCell>
                  ))}</TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.id} hover>
                      <TableCell sx={{ width: '54%', overflowWrap: 'anywhere' }}><Link href={`/admin/posts/${encodeURIComponent(row.id)}`}>{row.title}</Link></TableCell>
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
                  return <PaginationItem {...item} component={Link} href={conditionsUrl({ ...conditions, page: item.page })} prefetch={false} />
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
