import { FileText } from 'lucide-react'
import { paths } from './paths'

/** 실제 구현된 메뉴만 등록합니다. 셸은 메뉴별 컴포넌트와 업무 규칙을 알지 않습니다. */
export const adminNavigation = [
  { href: paths.admin.root, label: '게시글 관리', icon: FileText }
] as const
