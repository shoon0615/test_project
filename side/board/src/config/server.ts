import 'server-only'
import { join } from 'node:path'
import { parseServerEnvironment } from './env-schema'

/** 클라이언트 번들에 포함할 수 없는 서버 환경과 개발용 기본 설정입니다. */
export function getServerConfig() {
  const environment = parseServerEnvironment(process.env)
  const development = process.env.NODE_ENV === 'development'
  const authDirectory = environment.BOARD_AUTH_DIR ?? join(process.cwd(), '.board-auth')
  return {
    storage: environment.BOARD_STORAGE,
    databaseUrl: environment.DATABASE_URL,
    storageUrl: environment.JSON_SERVER_URL.replace(/\/+$/, ''),
    authDirectory,
    adminSessionDirectory:
      environment.BOARD_ADMIN_AUTH_DIR ?? join(authDirectory, 'admin-sessions'),
    adminUsername: environment.BOARD_ADMIN_USER ?? (development ? 'admin' : ''),
    adminPassword: environment.BOARD_ADMIN_PASSWORD ?? (development ? 'admin1234' : '')
  }
}
