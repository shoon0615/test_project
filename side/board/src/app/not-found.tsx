import { paths } from '@/config/paths'
import { StatusPage } from '@/common/components/feedback/status-page'

export default function NotFound() {
  return (
    <StatusPage
      title="페이지를 찾을 수 없습니다"
      description="글이 삭제되었거나 주소가 바뀌었을 수 있습니다."
      href={paths.home}
      linkLabel="목록으로"
    />
  )
}
