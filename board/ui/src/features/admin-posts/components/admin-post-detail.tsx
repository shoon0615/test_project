'use client'

import Link from 'next/link'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import { ArrowLeft, FileText, CalendarDays, UserRound } from 'lucide-react'
import type { StoredPost } from '@/domain/posts/model'
import { formatPostDate } from '@/domain/posts/format-date'
import { paths } from '@/config/paths'
import { AdminModerationForm } from './admin-moderation-form'
import { AdminModerationHistory } from './admin-moderation-history'
import { PostVisibilityChip } from './post-visibility-chip'

/** 본문과 운영 동작을 시각적으로 분리하고 작은 화면에서는 읽기 순서대로 배치합니다. */
export function AdminPostDetail({ post }: { post: StoredPost }) {
  return (
    <main>
      <Link
        href={paths.admin.root}
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-emerald-800"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        관리자 목록
      </Link>
      <header className="mb-7 space-y-3">
        <p className="text-xs text-slate-400">게시글 관리 / 상세</p>
        <div className="flex flex-wrap items-center gap-3">
          <h1>게시글 상세</h1>
          <PostVisibilityChip visibility={post.visibility} />
        </div>
        <p className="text-sm leading-6 text-slate-500">
          원문을 확인하고 공개 상태를 변경하거나 처리 이력을 살펴보세요.
        </p>
      </header>
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card component="article">
          <CardContent sx={{ p: { xs: 2.5, sm: 4 }, '&:last-child': { pb: { xs: 2.5, sm: 4 } } }}>
            <div className="mb-5 flex items-center gap-2 text-xs font-bold tracking-widest text-slate-400">
              <FileText className="size-4" aria-hidden="true" />
              POST CONTENT
            </div>
            <h2 className="text-2xl leading-snug font-bold tracking-tight wrap-anywhere">
              {post.title}
            </h2>
            <section
              aria-label="작성 정보"
              className="my-6 flex flex-wrap gap-4 border-b border-slate-100 pb-6 text-sm text-slate-500"
            >
              <span className="inline-flex items-center gap-2">
                <UserRound className="size-4" aria-hidden="true" />
                {post.authorName?.trim() || '작성자 미지정'}
              </span>
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="size-4" aria-hidden="true" />
                <time dateTime={post.createdAt}>{formatPostDate(post.createdAt)}</time>
              </span>
            </section>
            <section aria-label="게시글 내용">
              <p
                id="post-content"
                className="min-h-60 whitespace-pre-wrap wrap-anywhere text-[15px] leading-8"
              >
                {post.content}
              </p>
            </section>
          </CardContent>
        </Card>
        <Card>
          <CardContent sx={{ p: 3, '&:last-child': { pb: 3 } }}>
            <AdminModerationForm
              key={post.revision}
              post={{ id: post.id, visibility: post.visibility, revision: post.revision }}
            />
            <div className="mt-6 border-t border-slate-100 pt-5">
              <p className="mb-1 text-xs text-slate-400">게시글 ID</p>
              <p className="font-mono text-xs leading-5 break-all text-slate-500">{post.id}</p>
            </div>
          </CardContent>
        </Card>
      </div>
      <Card sx={{ mt: 3 }}>
        <CardContent sx={{ p: { xs: 2.5, sm: 4 }, '&:last-child': { pb: { xs: 2.5, sm: 4 } } }}>
          <AdminModerationHistory history={post.moderationHistory} />
        </CardContent>
      </Card>
    </main>
  )
}
