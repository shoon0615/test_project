import Pagination from '@mui/material/Pagination'
import PaginationItem from '@mui/material/PaginationItem'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { AdminConditionLink } from './admin-condition-link'
import type { Conditions } from '../model'

const navigationLabels = {
  first: '첫 페이지',
  previous: '이전 페이지',
  next: '다음 페이지',
  last: '마지막 페이지',
  'start-ellipsis': '생략된 페이지',
  'end-ellipsis': '생략된 페이지'
}

export function AdminPagination({
  conditions,
  page,
  totalPages
}: {
  conditions: Conditions
  page: number
  totalPages: number
}) {
  if (totalPages <= 1) return null
  return (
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
        getItemAriaLabel={(type, number) =>
          type === 'page' ? `${number}페이지` : navigationLabels[type]
        }
        renderItem={(item) => {
          if (
            item.type === 'page' &&
            totalPages >= 8 &&
            (page === 1 || page === totalPages) &&
            item.page != null &&
            item.page > 2 &&
            item.page < totalPages - 1
          )
            return null
          if (item.disabled || item.page == null) return <PaginationItem {...item} />
          return (
            <PaginationItem
              {...item}
              component={AdminConditionLink}
              nativeButton={false}
              role="link"
              conditions={{ ...conditions, page: item.page }}
            />
          )
        }}
        sx={{
          '& .MuiPagination-ul': { justifyContent: 'center' },
          '& .MuiPagination-ul > li': { border: 0, p: 0 },
          '& .MuiPagination-ul > li:empty': { display: 'none' }
        }}
      />
      <Typography
        variant="caption"
        color="text.secondary"
      >{`${page} / ${totalPages} 페이지`}</Typography>
    </Stack>
  )
}
