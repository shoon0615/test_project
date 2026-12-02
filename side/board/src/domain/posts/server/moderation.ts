import 'server-only'
import { randomUUID } from 'node:crypto'
import type { ModerationInput } from '../model'
import { findStoredPost, patchStoredPost, withPostLock } from './repository'

export class ModerationConflict extends Error {}

/** 사유·행위자는 서버 검증 후 전달하며 상태와 이력을 같은 PATCH에 저장합니다. */
export async function moderatePost(id: string, input: ModerationInput, actor: string) {
  return withPostLock(id, async () => {
    const post = await findStoredPost(id)
    if (!post) return undefined
    if (post.revision !== input.revision || post.visibility === input.visibility) {
      throw new ModerationConflict('게시글 상태가 변경되었습니다. 새로고침 후 다시 확인해 주세요.')
    }
    return patchStoredPost(id, {
      visibility: input.visibility,
      revision: post.revision + 1,
      moderationHistory: [
        ...post.moderationHistory,
        {
          id: randomUUID(),
          visibility: input.visibility,
          actor,
          reason: input.reason,
          createdAt: new Date().toISOString()
        }
      ]
    })
  })
}
