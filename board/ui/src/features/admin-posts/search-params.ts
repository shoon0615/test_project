import { createLoader, createParser, createSerializer, parseAsStringLiteral } from 'nuqs/server'
import { paths } from '@/config/paths'
import type { Conditions } from './model'

/** 폼·서버 페이지·API·브라우저 URL이 같은 규칙으로 조건을 해석합니다. */
export const adminSearchParams = {
  q: createParser({
    parse: (value) => (value.trim().length <= 200 ? value.trim() : null),
    serialize: (value) => value
  }).withDefault(''),
  author: parseAsStringLiteral(['all', 'assigned', 'unassigned'] as const).withDefault('all'),
  visibility: parseAsStringLiteral(['all', 'public', 'hidden'] as const).withDefault('all'),
  sort: parseAsStringLiteral(['title', 'author', 'createdAt'] as const).withDefault('createdAt'),
  order: parseAsStringLiteral(['asc', 'desc'] as const).withDefault('desc'),
  page: createParser({
    parse: (value) =>
      /^\d+$/.test(value) && Number.isSafeInteger(Number(value))
        ? Math.max(1, Number(value))
        : null,
    serialize: String
  }).withDefault(1)
}

export const loadConditions = createLoader(adminSearchParams)
const serializeConditions = createSerializer(adminSearchParams)

export function conditionsUrl(conditions: Conditions, base: string = paths.admin.root) {
  return serializeConditions(base, conditions)
}
