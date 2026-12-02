import { test, expect } from '@playwright/test'
import { ESLint } from 'eslint'

test('공통 코드의 업무 의존과 기능 간 직접 참조를 차단한다', async () => {
  const eslint = new ESLint()
  const [common] = await eslint.lintText(
    "import { postSchema } from '@/domain/posts/model'; export const schema = postSchema",
    { filePath: 'src/common/lib/http-client.ts' }
  )
  expect(common.messages.map((message) => message.ruleId)).toContain('import/no-restricted-paths')
  const [feature] = await eslint.lintText(
    "import { resultSchema } from '@/features/admin-posts/model'; export const schema = resultSchema",
    { filePath: 'src/features/posts/api/create-post.ts' }
  )
  expect(feature.messages.map((message) => message.ruleId)).toContain('import/no-restricted-paths')
})

test('클라이언트의 서버 모듈 import는 거부하고 공개 모델은 허용한다', async () => {
  const eslint = new ESLint()
  const [invalid] = await eslint.lintText(
    "'use client'; import { getAdminAccess } from '@/domain/auth/server/admin-session'; export const load = getAdminAccess",
    { filePath: 'src/features/posts/api/create-post.ts' }
  )
  expect(invalid.messages.map((message) => message.ruleId)).toContain(
    'architecture/client-boundary'
  )
  const [valid] = await eslint.lintText(
    "import { postSchema } from '@/domain/posts/model'; export const schema = postSchema",
    { filePath: 'src/features/posts/api/create-post.ts' }
  )
  expect(valid.errorCount).toBe(0)
})
