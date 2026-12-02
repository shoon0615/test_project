import { paths } from '@/config/paths'
import { StatusPage } from '@/common/components/feedback/status-page'

export default function AdminNotFound() {
  return (
    <StatusPage
      title="관리자 페이지를 찾을 수 없습니다"
      description="글이 삭제되었거나 주소가 바뀌었을 수 있습니다. 관리자 목록에서 다시 확인해 주세요."
      href={paths.admin.root}
      linkLabel="관리자 목록"
    />
  )
}
