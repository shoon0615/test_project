import Link from 'next/link'
import { paths } from '@/config/paths'
import { Button } from '@/common/components/ui/button'

export default function NotFound() {
  return (
    <main>
      <h1>페이지를 찾을 수 없습니다</h1>
      <p className="my-4">글이 삭제되었거나 주소가 바뀌었을 수 있습니다.</p>
      <Button asChild variant="outline">
        <Link href={paths.home}>목록으로</Link>
      </Button>
    </main>
  )
}
