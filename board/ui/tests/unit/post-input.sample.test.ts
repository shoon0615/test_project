import { expect, test } from 'vitest'
import { postInputSchema } from '@/domain/posts/model'

// 단위 테스트: 화면이나 서버 없이 기존 업무 규칙을 직접 확인합니다.
test('샘플: 게시글 제목과 본문의 앞뒤 공백을 정리한다', () => {
  const result = postInputSchema.parse({ title: '  첫 글  ', content: '  안녕하세요  ' })

  expect(result).toEqual({ title: '첫 글', content: '안녕하세요' })
})

test('샘플: 공백뿐인 제목은 저장할 수 없다', () => {
  const result = postInputSchema.safeParse({ title: '   ', content: '본문' })

  expect(result.success).toBe(false)
})
