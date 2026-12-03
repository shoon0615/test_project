'use client'

import { useRef } from 'react'
import { useSuspenseQuery } from '@tanstack/react-query'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { FileText } from 'lucide-react'
import { throwQueryError } from '@/common/lib/query-client'
import { QueryBoundary, type QueryBoundaryRef } from '@/common/components/feedback/query-boundary'
import { LoadingState } from '@/common/components/feedback/loading-state'
import { DataTable } from '@/common/components/table/data-table'
import { AdminSearchForm } from './admin-search-form'
import { adminPostColumns } from './admin-post-columns'
import { AdminPagination } from './admin-pagination'
import { useAdminConditions } from '../hooks/use-admin-conditions'
import { adminPostsOptions } from '../queries'
import { conditionsUrl } from '../search-params'
import type { Conditions } from '../model'

/** 검색 폼은 일반 조회 경계 밖에 두며 인증 보호는 관리자 레이아웃에서 맡습니다. */
export function AdminList() {
  const { conditions, refreshConditions } = useAdminConditions()
  const boundary = useRef<QueryBoundaryRef>(null)

  function search(next: Conditions) {
    const request = refreshConditions(next)
    // 같은 URL의 검색은 resetKeys가 바뀌지 않으므로, 시작된 요청에 경계를 다시 연결합니다.
    if (conditionsUrl(next) === conditionsUrl(conditions)) boundary.current?.reset()
    return request
  }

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
      <AdminSearchForm conditions={conditions} onSearch={search} />
      <QueryBoundary
        ref={boundary}
        resetKeys={[conditionsUrl(conditions)]}
        errorMessage="목록을 갱신하지 못했습니다. 잠시 후 다시 시도해 주세요."
        loadingFallback={<LoadingState label="게시글을 조회하는 중입니다." />}
      >
        <ListResults conditions={conditions} />
      </QueryBoundary>
    </Paper>
  )
}

function ListResults({ conditions }: { conditions: Conditions }) {
  const query = useSuspenseQuery(adminPostsOptions(conditions))
  throwQueryError(query)
  const { data, isFetching } = query
  return (
    <div aria-busy={isFetching}>
      <Typography role="status" color="text.secondary" variant="body2" sx={{ mb: 1.5 }}>
        {data.total > 0
          ? `${conditions.q ? '검색 결과' : '전체 게시글'} ${data.total}개`
          : conditions.q || conditions.author !== 'all'
            ? '검색 결과가 없습니다.'
            : '게시글이 없습니다.'}
        {isFetching && ' 갱신 중입니다.'}
      </Typography>
      {data.rows.length > 0 && (
        <>
          <p className="mb-3 text-xs text-slate-400 sm:hidden">
            표를 좌우로 스크롤해 작성자·작성일·공개 상태를 확인하세요.
          </p>
          <DataTable
            rows={data.rows}
            columns={adminPostColumns(conditions)}
            rowKey={(row) => row.id}
            label="게시글 목록"
            minWidth={760}
          />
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
      <AdminPagination conditions={conditions} page={data.page} totalPages={data.totalPages} />
    </div>
  )
}
