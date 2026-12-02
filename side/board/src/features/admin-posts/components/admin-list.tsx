'use client'
import { paths } from '@/config/paths'

import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import { HttpError } from '@/common/lib/http-client'
import { LoadingState } from '@/common/components/feedback/loading-state'
import { AdminSearchForm } from './admin-search-form'
import { AdminPostTable } from './admin-post-table'
import { AdminPagination } from './admin-pagination'
import { useAdminPosts } from '../hooks/use-admin-posts'
import { useAdminConditions } from '../hooks/use-admin-conditions'

export function AdminList() {
  const { conditions } = useAdminConditions()
  const query = useAdminPosts(conditions)
  if (query.error instanceof HttpError && [401, 403].includes(query.error.status)) {
    return (
      <main>
        <p role="alert">관리자 인증을 다시 확인해 주세요.</p>
        <a href={paths.admin.login()}>관리자 로그인</a>
      </main>
    )
  }
  const data = query.data
  return (
    <Paper
      component="main"
      variant="outlined"
      sx={{
        width: 'min(100% - 2rem, 64rem)',
        mx: 'auto',
        my: { xs: 2, sm: 5 },
        p: { xs: 2, sm: 4 },
        borderRadius: 3
      }}
    >
      <Stack
        direction="row"
        sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1.5 }}
      >
        <Box>
          <Typography component="h1" variant="h5" sx={{ fontWeight: 700 }}>
            관리자 게시글 목록
          </Typography>
          <Typography color="text.secondary" variant="body2">
            관리자 전용 · 읽기 전용
          </Typography>
        </Box>
        <Box component="form" action={paths.api.adminSession} method="post">
          <input type="hidden" name="action" value="logout" />
          <Button type="submit">로그아웃</Button>
        </Box>
      </Stack>
      <AdminSearchForm />
      {query.isError && (
        <Box role="alert">
          <Typography color="error">
            목록을 갱신하지 못했습니다. 잠시 후 다시 시도해 주세요.
          </Typography>
          <Button onClick={() => void query.refetch()} disabled={query.isFetching}>
            다시 시도
          </Button>
        </Box>
      )}
      <div aria-busy={query.isFetching}>
        {query.isPending && <LoadingState label="게시글을 조회하는 중입니다." />}
        {data && (
          <>
            <Typography role="status" color="text.secondary" variant="body2" sx={{ mb: 1.5 }}>
              {data.total > 0
                ? `${conditions.q ? '검색 결과' : '전체 게시글'} ${data.total}개`
                : conditions.q || conditions.author !== 'all'
                  ? '검색 결과가 없습니다.'
                  : '게시글이 없습니다.'}
              {query.isFetching && ' 갱신 중입니다.'}
            </Typography>
            {data.rows.length > 0 && <AdminPostTable rows={data.rows} conditions={conditions} />}
            <AdminPagination
              conditions={conditions}
              page={data.page}
              totalPages={data.totalPages}
            />
          </>
        )}
      </div>
    </Paper>
  )
}
