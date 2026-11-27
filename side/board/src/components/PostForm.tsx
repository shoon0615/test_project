'use client'

import { useRef, type FormEvent } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { errorMessage, savePost } from '@/api'
import { Dialog } from '@/components/Dialog'
import { postInputSchema, type Post, type PostInput } from '@/post'

type PostFormProps = {
  post?: Post
  onClose: () => void
  onSave: (post: Post) => void
}

export function PostForm({ post, onClose, onSave }: PostFormProps) {
  const submitPending = useRef(false)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(postInputSchema),
    defaultValues: { title: post?.title ?? '', content: post?.content ?? '' },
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
    <Dialog title={post ? '게시글 수정' : '글쓰기'} busy={isSubmitting} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <fieldset>
          <label htmlFor="title">제목</label>
          <input
            id="title"
            {...register('title')}
            required
            readOnly={isSubmitting}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'title-error' : undefined}
          />
          {errors.title && <p id="title-error" className="form-error">{errors.title.message}</p>}
          <label htmlFor="content">본문</label>
          <textarea
            id="content"
            {...register('content')}
            rows={7}
            required
            readOnly={isSubmitting}
            aria-invalid={Boolean(errors.content)}
            aria-describedby={errors.content ? 'content-error' : undefined}
          />
          {errors.content && <p id="content-error" className="form-error">{errors.content.message}</p>}
          <div className="actions">
            <button type="button" disabled={isSubmitting} onClick={onClose}>취소</button>
            <button className="primary" type="submit" disabled={isSubmitting}>저장</button>
          </div>
        </fieldset>
        <p role="status">{isSubmitting ? '저장 중입니다.' : ''}</p>
        {errors.root?.server && <p role="alert" className="form-error">{errors.root.server.message}</p>}
      </form>
    </Dialog>
  )
}
