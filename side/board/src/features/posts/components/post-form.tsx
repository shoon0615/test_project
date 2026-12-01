'use client'

import { useRef, type FormEvent } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { errorMessage } from '@/common/lib/http-client'
import { savePost } from '../api'
import { Button } from '@/common/components/ui/button'
import { DialogClose, DialogContent, DialogTitle } from '@/common/components/ui/dialog'
import { Input } from '@/common/components/ui/input'
import { Label } from '@/common/components/ui/label'
import { Textarea } from '@/common/components/ui/textarea'
import { postInputSchema, type Post, type PostInput } from '@/features/posts/model'

type PostFormProps = {
  post?: Post
  onSave: (post: Post) => void
}

export function PostForm({ post, onSave }: PostFormProps) {
  const submitPending = useRef(false)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(postInputSchema),
    defaultValues: { title: post?.title ?? '', content: post?.content ?? '' }
  })

  async function save(input: PostInput) {
    let saved: Post
    try {
      saved = await savePost(input, post?.id)
    } catch (error) {
      setError('root.server', { message: errorMessage(error) })
      return
    }
    onSave(saved)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // 버튼이 비활성화되기 전에 제출 이벤트가 연속으로 들어올 수 있다.
    if (submitPending.current) return
    submitPending.current = true
    try {
      await handleSubmit(save)(event)
    } finally {
      submitPending.current = false
    }
  }

  return (
    <DialogContent
      className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl"
      aria-describedby={undefined}
      showCloseButton={false}
      onEscapeKeyDown={(event) => {
        if (submitPending.current) event.preventDefault()
      }}
      onPointerDownOutside={(event) => event.preventDefault()}
    >
      <DialogTitle>{post ? '게시글 수정' : '글쓰기'}</DialogTitle>
      <form onSubmit={submit} noValidate>
        <fieldset className="grid min-w-0 gap-2">
          <Label htmlFor="title">제목</Label>
          <Input
            id="title"
            {...register('title')}
            required
            readOnly={isSubmitting}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'title-error' : undefined}
          />
          {errors.title && (
            <p id="title-error" className="text-sm text-destructive">
              {errors.title.message}
            </p>
          )}
          <Label className="mt-2" htmlFor="content">
            본문
          </Label>
          <Textarea
            id="content"
            {...register('content')}
            className="field-sizing-fixed resize-y"
            rows={7}
            required
            readOnly={isSubmitting}
            aria-invalid={Boolean(errors.content)}
            aria-describedby={errors.content ? 'content-error' : undefined}
          />
          {errors.content && (
            <p id="content-error" className="text-sm text-destructive">
              {errors.content.message}
            </p>
          )}
          <div className="mt-2 flex flex-wrap justify-end gap-2">
            <DialogClose asChild>
              <Button variant="outline" type="button" disabled={isSubmitting}>
                취소
              </Button>
            </DialogClose>
            <Button type="submit" disabled={isSubmitting}>
              저장
            </Button>
          </div>
        </fieldset>
        <p role="status" className="mt-2 text-sm empty:mt-0">
          {isSubmitting ? '저장 중입니다.' : ''}
        </p>
        {errors.root?.server && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {errors.root.server.message}
          </p>
        )}
      </form>
    </DialogContent>
  )
}
