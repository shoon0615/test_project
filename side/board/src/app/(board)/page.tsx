import { PostBoard } from '@/features/posts/server/post-board'

export const dynamic = 'force-dynamic'

export default function BoardPage({
  searchParams
}: {
  searchParams: Promise<{ q?: string | string[]; page?: string | string[] }>
}) {
  return <PostBoard searchParams={searchParams} />
}
