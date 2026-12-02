import { test, expect } from '@playwright/test'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

test('이관 CLI는 .env.local의 잘못된 DB 설정을 무시하지 않고 비밀 없이 거부한다', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'board-env-'))
  try {
    await writeFile(join(directory, 'db.json'), '{"posts":[]}')
    await writeFile(join(directory, '.env.local'), 'DATABASE_URL=private-fixture-invalid-url\n')
    const environment = { ...process.env, TSX_TSCONFIG_PATH: resolve('tsconfig.json') }
    for (const key of Object.keys(environment)) {
      if (
        key.startsWith('BOARD_') ||
        ['DATABASE_URL', 'DIRECT_URL', 'JSON_SERVER_URL'].includes(key)
      )
        delete environment[key]
    }
    const run = () =>
      spawnSync(
        process.execPath,
        [
          '--conditions=react-server',
          '--import',
          pathToFileURL(resolve('node_modules/tsx/dist/loader.mjs')).href,
          resolve('scripts/database.ts'),
          'import'
        ],
        { cwd: directory, env: environment, encoding: 'utf8' }
      )
    const result = run()
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('DB 작업에 실패했습니다')
    expect(result.stderr).not.toContain('private-fixture-invalid-url')
    await writeFile(
      join(directory, '.env.local'),
      'DATABASE_URL=postgresql://fixture@127.0.0.1:1/fixture\n'
    )
    const valid = run()
    expect(valid.status).toBe(0)
    expect(valid.stdout).toContain('"mode":"dry-run"')
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
