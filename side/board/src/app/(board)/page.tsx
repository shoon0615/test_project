import { PostBoard } from '@/app/(board)/_components/post-board'

export const dynamic = 'force-dynamic'

export default function BoardPage({
  searchParams
}: {
  searchParams: Promise<{ q?: string | string[]; page?: string | string[] }>
}) {
  return <PostBoard searchParams={searchParams} />
}
