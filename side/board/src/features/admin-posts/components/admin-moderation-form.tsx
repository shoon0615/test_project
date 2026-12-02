'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Button from '@mui/material/Button'
import { Form } from '@/common/components/form/form'
import { FormServerError } from '@/common/components/form/form-field'
import { FormTextField } from '@/common/components/form/form-text-field'
import { useSchemaForm } from '@/common/components/form/use-schema-form'
import { HttpError } from '@/common/lib/http-client'
import { paths } from '@/config/paths'
import { moderationInputSchema, type ModerationInput, type StoredPost } from '@/domain/posts/model'
import { useModeratePost } from '../hooks/use-moderate-post'
import Alert from '@mui/material/Alert'
import { ShieldCheck } from 'lucide-react'
import { PostVisibilityChip } from './post-visibility-chip'

export function AdminModerationForm({
  post
}: {
  post: Pick<StoredPost, 'id' | 'visibility' | 'revision'>
}) {
  const mutation = useModeratePost(post.id)
  const router = useRouter()
  const [refreshing, startRefresh] = useTransition()
  const [saved, setSaved] = useState(false)
  const form = useSchemaForm<ModerationInput>(moderationInputSchema, {
    defaultValues: {
      visibility: post.visibility === 'public' ? 'hidden' : 'public',
      revision: post.revision,
      reason: ''
    }
  })
  const busy = form.formState.isSubmitting || refreshing || saved
  return (
    <section aria-label="게시글 운영" className="grid gap-5">
      <div className="flex items-center gap-2">
        <ShieldCheck className="size-5 text-emerald-700" aria-hidden="true" />
        <h2 className="text-base font-bold">게시글 운영</h2>
      </div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-500">현재 공개 상태</span>
        <PostVisibilityChip visibility={post.visibility} />
      </div>
      <Alert
        role="note"
        severity={post.visibility === 'public' ? 'info' : 'warning'}
        sx={{ fontSize: 12, lineHeight: 1.8 }}
      >
        {post.visibility === 'public'
          ? '숨기면 작성자를 포함한 사용자가 목록·검색·상세에서 이 글을 볼 수 없습니다.'
          : '현재 사용자에게 표시되지 않습니다. 복구하면 목록과 상세에서 다시 공개됩니다.'}
      </Alert>
      <Form
        form={form}
        onSubmit={async (values) => {
          await mutation.mutateAsync(values)
          setSaved(true)
        }}
        className="grid gap-3"
      >
        <FormTextField<ModerationInput>
          name="reason"
          label="처리 사유"
          multiline
          minRows={2}
          disabled={busy}
          helperText="사유는 운영 기록에 남습니다. 1~500자로 입력해 주세요."
          size="small"
        />
        <FormServerError />
        <Button
          type="submit"
          variant="contained"
          color={post.visibility === 'public' ? 'warning' : 'primary'}
          fullWidth
          disabled={busy}
        >
          {busy ? '처리 중…' : post.visibility === 'public' ? '숨김' : '복구'}
        </Button>
        {mutation.error instanceof HttpError && mutation.error.status === 401 && (
          <a href={paths.admin.login()}>관리자 재로그인</a>
        )}
        {mutation.error instanceof HttpError && [409, 503].includes(mutation.error.status) && (
          <Button
            type="button"
            disabled={busy}
            onClick={() => startRefresh(() => router.refresh())}
          >
            최신 상태 다시 확인
          </Button>
        )}
      </Form>
    </section>
  )
}
