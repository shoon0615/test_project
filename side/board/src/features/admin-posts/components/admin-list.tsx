'use client'
import { paths } from '@/config/paths'

import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import { HttpError } from '@/common/lib/http-client'
import { LoadingState } from '@/common/components/feedback/loading-state'
import { FileText } from 'lucide-react'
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
        width: '100%',
        p: { xs: 2, sm: 4 },
        borderRadius: '16px'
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
            게시글을 검색하고 공개 상태와 처리 이력을 관리하세요.
          </Typography>
        </Box>
        <FileText aria-hidden="true" className="hidden size-8 text-emerald-700 sm:block" />
      </Stack>
      <AdminSearchForm />
      {query.isError && (
        <Box role="alert" sx={{ p: 2, mb: 2, bgcolor: '#fff4f3', borderRadius: 2 }}>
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
            {data.rows.length > 0 && (
              <>
                <p className="mb-3 text-xs text-slate-400 sm:hidden">
                  표를 좌우로 스크롤해 작성자·작성일·공개 상태를 확인하세요.
                </p>
                <AdminPostTable rows={data.rows} conditions={conditions} />
              </>
            )}
            {data.rows.length === 0 && (
              <Box
                sx={{
                  py: 6,
                  textAlign: 'center',
                  bgcolor: '#f8fafb',
                  border: '1px dashed #dce3e8',
                  borderRadius: 2
                }}
              >
                <FileText aria-hidden="true" className="mx-auto mb-3 size-9 text-slate-300" />
                <Typography variant="body2" color="text.secondary">
                  검색어 또는 필터를 변경해 다시 확인해 주세요.
                </Typography>
              </Box>
            )}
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
