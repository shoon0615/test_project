import 'server-only'
import { sharedDatabase } from '@/common/server/database'
import { getServerConfig } from '@/config/server'

/** 파일·DB 모드는 모든 저장소에 동일하게 적용합니다. 자동 fallback은 없습니다. */
export function postgresEnabled() {
  return getServerConfig().storage === 'postgres'
}

export function getDatabase() {
  const url = getServerConfig().databaseUrl
  if (!url) throw new Error('DATABASE_URL 설정이 필요합니다.')
  return sharedDatabase(url)
}
