'use client'

import { Form } from '@/common/components/form/form'
import { FormField, FormServerError } from '@/common/components/form/form-field'
import { useSchemaForm } from '@/common/components/form/use-schema-form'
import { Button } from '@/common/components/ui/button'
import { DialogClose, DialogContent, DialogTitle } from '@/common/components/ui/dialog'
import { postInputSchema, type Post, type PostInput } from '@/domain/posts/model'
import { createPost } from '../api/create-post'
import { updatePost } from '../api/update-post'

type PostFormProps = {
  post?: Post
  onSave: (post: Post) => void
}

export function PostForm({ post, onSave }: PostFormProps) {
  const form = useSchemaForm(postInputSchema, {
    defaultValues: { title: post?.title ?? '', content: post?.content ?? '' }
  })
  const { isSubmitting } = form.formState

  async function save(input: PostInput) {
    const saved = post ? await updatePost(post.id, input) : await createPost(input)
    onSave(saved)
  }

  return (
    <DialogContent
      className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl p-6 sm:max-w-xl sm:p-8"
      aria-describedby={undefined}
      showCloseButton={false}
      onEscapeKeyDown={(event) => {
        if (isSubmitting) event.preventDefault()
      }}
      onPointerDownOutside={(event) => event.preventDefault()}
    >
      <DialogTitle>{post ? '게시글 수정' : '글쓰기'}</DialogTitle>
      <Form form={form} onSubmit={save}>
        <fieldset className="grid min-w-0 gap-2">
          <FormField<PostInput> name="title" label="제목" inputProps={{ required: true }} />
          <FormField<PostInput>
            name="content"
            label="본문"
            multiline
            inputProps={{ className: 'field-sizing-fixed resize-y', rows: 7, required: true }}
          />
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
        <FormServerError className="mt-2 text-sm text-destructive" />
      </Form>
    </DialogContent>
  )
}
