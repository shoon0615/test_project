import type { Post } from './model'

/** 화면 표시와 서버 권한 검사가 함께 사용하는 작성자 판정입니다. */
export function ownsPost(post: Post, memberId?: string) {
  return Boolean(memberId && post.authorId === memberId)
}
