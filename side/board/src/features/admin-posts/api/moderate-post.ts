import { requestJson } from '@/common/lib/http-client'
import { paths } from '@/config/paths'
import { storedPostSchema, type ModerationInput } from '@/domain/posts/model'

export function submitModeration(id: string, input: ModerationInput) {
  return requestJson(paths.api.adminModeration(id), storedPostSchema, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input)
  })
}
