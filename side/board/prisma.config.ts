import { config } from 'dotenv'
import { defineConfig } from 'prisma/config'
import { parseServerEnvironment } from './src/config/env-schema'

config({ path: ['.env.local', '.env'], quiet: true })
const configuredUrl = process.env.DIRECT_URL ?? process.env.DATABASE_URL
// URL 검증 오류에는 비밀을 넣지 않으며 generate/validate는 주소 없이 실행할 수 있습니다.
if (configuredUrl) parseServerEnvironment({ DATABASE_URL: configuredUrl })
// Supabase의 공개 public 스키마에 migration 이력이 노출되지 않게 합니다.
const address = configuredUrl ? new URL(configuredUrl) : undefined
address?.searchParams.set('schema', 'board')
const url = address?.href

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url }
})
