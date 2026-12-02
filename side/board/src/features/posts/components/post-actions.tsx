'use client'
import { paths } from '@/config/paths'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { errorMessage } from '@/common/lib/http-client'
import { deletePost } from '../api/delete-post'
import dynamic from 'next/dynamic'
import { Button } from '@/common/components/ui/button'
import { Dialog, DialogTrigger } from '@/common/components/ui/dialog'
import type { Post } from '@/domain/posts/model'

const PostForm = dynamic(() =>
  import('@/features/posts/components/post-form').then((module) => module.PostForm)
)

export function PostActions({ post }: { post: Post }) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')

  async function remove() {
    if (busy || !window.confirm('이 게시글을 삭제할까요?')) return
    setBusy(true)
    setStatus('삭제 중입니다.')
    try {
      await deletePost(post.id)
      router.replace(paths.home)
      router.refresh()
    } catch (error) {
      setStatus(errorMessage(error))
      setBusy(false)
    }
  }

  return (
    <Dialog open={editing} onOpenChange={setEditing}>
      <p role="status">{status}</p>
      <div className="mt-4 flex flex-wrap justify-end gap-3">
        <Button asChild variant="outline">
          <Link href={paths.home} prefetch={false}>
            목록
          </Link>
        </Button>
        <DialogTrigger asChild>
          <Button variant="outline" type="button" disabled={busy}>
            수정
          </Button>
        </DialogTrigger>
        <Button variant="destructive" type="button" disabled={busy} onClick={remove}>
          삭제
        </Button>
      </div>
      {editing && (
        <PostForm
          post={post}
          onSave={() => {
            setEditing(false)
            setStatus('게시글을 저장했습니다.')
            router.refresh()
          }}
        />
      )}
    </Dialog>
  )
}
