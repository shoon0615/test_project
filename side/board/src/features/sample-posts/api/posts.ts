import { requestJson } from '@/common/lib/http-client'
import { paths } from '@/config/paths'
import { postSchema } from '@/domain/posts/model'

/** 실제 공개 API를 읽고 기존 계약으로 응답을 검사합니다. 가짜 응답은 테스트에서만 만듭니다. */
export function fetchSamplePosts() {
  return requestJson(paths.api.posts, postSchema.array())
}
