'use client'
import { paths } from '@/config/paths'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import dynamic from 'next/dynamic'
import { Button } from '@/common/components/ui/button'
import { Dialog, DialogTrigger } from '@/common/components/ui/dialog'

const PostForm = dynamic(() =>
  import('@/features/posts/components/post-form').then((module) => module.PostForm)
)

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
          onSave={() => {
            setOpen(false)
            router.replace(paths.home)
            router.refresh()
          }}
        />
      )}
    </Dialog>
  )
}
