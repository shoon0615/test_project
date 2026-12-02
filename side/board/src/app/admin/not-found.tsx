import Link from 'next/link'
import { paths } from '@/config/paths'

export default function AdminNotFound() {
  return (
    <main>
      <h1>관리자 페이지를 찾을 수 없습니다</h1>
      <p>글이 삭제되었거나 주소가 바뀌었을 수 있습니다.</p>
      <Link href={paths.admin.root}>관리자 목록</Link>
    </main>
  )
}
