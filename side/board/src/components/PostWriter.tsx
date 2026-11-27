'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { PostForm } from '@/components/PostForm'
import { Button } from '@/components/ui/button'
import { Dialog, DialogTrigger } from '@/components/ui/dialog'

export function PostWriter() {
  const router = useRouter()
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button">글쓰기</Button>
      </DialogTrigger>
      {open && (
        <PostForm
          onSave={(post) => {
            setOpen(false)
            router.push(`/posts/${post.id}`)
            router.refresh()
          }}
        />
      )}
    </Dialog>
  )
}
