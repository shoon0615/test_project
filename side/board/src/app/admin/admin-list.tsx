'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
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
import TableSortLabel from '@mui/material/TableSortLabel'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { createTheme, ThemeProvider } from '@mui/material/styles'
import { conditionsUrl, filterSchema, type Conditions, type Filters, type Result } from './query'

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

export function AdminList(props: Props) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } }))
  return <QueryClientProvider client={client}><AdminListContent {...props} /></QueryClientProvider>
}

function AdminListContent({ conditions, initialResult }: Props) {
  const router = useRouter()
  const { register, control, handleSubmit, formState: { errors } } = useForm<Filters>({ resolver: zodResolver(filterSchema), values: { q: conditions.q, author: conditions.author } })
  const { data, isError } = useQuery({
    queryKey: ['admin-posts', conditions],
    queryFn: async () => {
      const response = await fetch(conditionsUrl(conditions, '/api/admin/posts'))
      if (!response.ok) throw new Error('목록을 불러오지 못했습니다.')
      return response.json() as Promise<Result>
    },
    initialData: initialResult,
  })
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
              <Typography color="text.secondary" variant="body2">개발용 미리보기 · 읽기 전용</Typography>
            </Box>
          </Stack>
          <Box component="form" role="search" onSubmit={handleSubmit((filters) => router.push(conditionsUrl({ ...conditions, ...filters, page: 1 })))} sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, my: 2.5 }}>
            <TextField id="admin-search" label="제목 검색" type="search" size="small" error={!!errors.q} helperText={errors.q ? '검색어는 200자까지 입력할 수 있습니다.' : undefined} {...register('q')} sx={{ flex: '1 1 12rem', minWidth: 0 }} />
            <Controller name="author" control={control} render={({ field }) => (
              <TextField select label="작성자" size="small" {...field}>
                <MenuItem value="all">전체</MenuItem><MenuItem value="assigned">지정됨</MenuItem><MenuItem value="unassigned">미지정</MenuItem>
              </TextField>
            )} />
            <Button type="submit" variant="contained">검색</Button>
            {(query || conditions.author !== 'all') && <Button component={Link} href="/admin">초기화</Button>}
          </Box>
          {isError && <Typography color="error">목록을 갱신하지 못했습니다. 잠시 후 다시 시도해 주세요.</Typography>}
          <Typography color="text.secondary" variant="body2" sx={{ mb: 1.5 }}>
            {total > 0 ? `${query ? '검색 결과' : '전체 게시글'} ${total}개`
              : query ? '검색 결과가 없습니다.' : '게시글이 없습니다.'}
          </Typography>
          {rows.length > 0 && (
            <TableContainer component={Paper} variant="outlined" role="region" aria-label="게시글 목록" tabIndex={0}>
              <Table size="small" sx={{ minWidth: 420, '& td, & th': { py: 1.25 } }}>
                <TableHead sx={{ bgcolor: '#f3f6f5' }}>
                  <TableRow>{([['title', '제목'], ['author', '작성자'], ['createdAt', '작성일']] as const).map(([field, label]) => (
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
