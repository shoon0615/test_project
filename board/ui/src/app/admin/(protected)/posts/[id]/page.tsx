import { paths } from '@/config/paths'
import { notFound, redirect } from 'next/navigation'
import { findStoredPost } from '@/domain/posts/server/repository'
import { getAdminAccess } from '@/domain/auth/server/admin-session'
import { AdminPostDetail } from '@/features/admin-posts/components/admin-post-detail'

export const dynamic = 'force-dynamic'

export default async function AdminPostPage({ params }: { params: Promise<{ id: string }> }) {
  if ((await getAdminAccess()) !== 'allowed') redirect(paths.admin.login())

  const { id } = await params
  const post = await findStoredPost(id)
  if (!post) notFound()

  return <AdminPostDetail post={post} />
}
