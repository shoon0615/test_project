'use client'

import { useSuspenseQuery } from '@tanstack/react-query'
import { QueryBoundary } from '@/common/components/feedback/query-boundary'
import { throwQueryError } from '@/common/lib/query-client'
import { fetchSamplePosts } from '../api/posts'

/** 학습용 목록입니다. 상위 QueryProvider는 캐시, 이 경계는 로딩·오류·재시도를 담당합니다. */
export function SamplePostList() {
  return (
    <QueryBoundary errorMessage="게시글을 불러오지 못했습니다.">
      <PostResults />
    </QueryBoundary>
  )
}

function PostResults() {
  const query = useSuspenseQuery({
    queryKey: ['sample-posts'],
    queryFn: fetchSamplePosts
  })
  // 캐시가 있는 재조회 오류도 공통 경계로 전달합니다.
  throwQueryError(query)

  if (!query.data.length) return <p>게시글이 없습니다.</p>

  return (
    <ul>
      {query.data.map((post) => (
        <li key={post.id}>{post.title}</li>
      ))}
    </ul>
  )
}
