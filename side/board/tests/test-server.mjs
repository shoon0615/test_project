import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { cp, mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import jsonServer from 'json-server'

/** 실제 로컬 db.json과 세션을 건드리지 않는 임시 테스트 서버입니다.
 * @param {{ development?: boolean, bundler?: string, databaseUrl?: string }} options
 */
export async function startTestServer({
  development = false,
  bundler = 'turbopack',
  databaseUrl
} = {}) {
  const directory = await mkdtemp(join(tmpdir(), 'board-browser-'))
  const project = fileURLToPath(new URL('..', import.meta.url))
  const serverDirectory = development ? join(directory, 'project') : project
  if (development) {
    await mkdir(serverDirectory)
    for (const name of [
      'src',
      'package.json',
      'tsconfig.json',
      'next-env.d.ts',
      'postcss.config.mjs'
    ]) {
      await cp(join(project, name), join(serverDirectory, name), { recursive: true })
    }
    await symlink(join(project, 'node_modules'), join(serverDirectory, 'node_modules'), 'dir')
    if (bundler === 'turbopack') {
      await writeFile(
        join(serverDirectory, 'next.config.mjs'),
        `export default ${JSON.stringify({
          experimental: { turbopackAdditionalRoots: { dependencies: { path: project } } }
        })}`
      )
    }
  }
  const dbFile = join(directory, 'db.json')
  await writeFile(
    dbFile,
    JSON.stringify({
      posts: Array.from({ length: 12 }, (_, index) => ({
        id: `browser-${index + 1}`,
        title: `검증 게시글 ${String(index + 1).padStart(2, '0')}`,
        content: '브라우저 검증 본문',
        createdAt: new Date(Date.UTC(2026, 0, index + 1)).toISOString(),
        ...(index % 2 === 0 && { authorName: '검증 작성자' })
      }))
    })
  )
  let failure = false
  let delay = 0
  const app = jsonServer.create()
  app.use(async (_request, response, next) => {
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay))
    if (failure) return response.status(503).json({ error: 'test storage unavailable' })
    next()
  })
  app.use(jsonServer.bodyParser)
  app.use(jsonServer.router(dbFile))
  const storage = app.listen(0, '127.0.0.1')
  await once(storage, 'listening')
  const storageUrl = `http://127.0.0.1:${storage.address().port}`
  const server = spawn(
    process.execPath,
    [
      join(project, 'node_modules/next/dist/bin/next'),
      ...(development ? ['dev', `--${bundler}`] : ['start']),
      '-H',
      '127.0.0.1',
      '-p',
      '0'
    ],
    {
      cwd: serverDirectory,
      detached: process.platform !== 'win32',
      env: {
        ...process.env,
        BOARD_STORAGE: databaseUrl ? 'postgres' : 'json',
        DATABASE_URL: databaseUrl,
        JSON_SERVER_URL: storageUrl,
        BOARD_AUTH_DIR: join(directory, 'auth'),
        BOARD_ADMIN_AUTH_DIR: join(directory, 'admin-auth'),
        BOARD_ADMIN_USER: 'admin',
        BOARD_ADMIN_PASSWORD: 'browser-test-password'
      }
    }
  )
  const output = createInterface({ input: server.stdout })
  const errors = []
  server.stderr.on('data', (chunk) => errors.push(chunk.toString()))
  if (development) server.stderr.pipe(process.stderr)
  async function close() {
    const exited =
      server.exitCode === null && server.signalCode === null ? once(server, 'exit') : null
    if (process.platform !== 'win32') {
      try {
        process.kill(-server.pid, 'SIGTERM')
      } catch (error) {
        if (error.code !== 'ESRCH') throw error
      }
    } else if (exited) {
      server.kill()
    }
    if (exited) await exited
    output.close()
    storage.closeAllConnections()
    await new Promise((resolve) => storage.close(resolve))
    await rm(directory, { recursive: true, force: true })
  }
  let timer
  try {
    const address = await Promise.race([
      (async () => {
        for await (const line of output) {
          const url = line.match(/Local:\s+(http:\/\/[^\s]+)/)?.[1]
          if (url) return url
        }
        throw new Error('테스트 서버 주소를 확인하지 못했습니다.')
      })(),
      once(server, 'exit').then(() => {
        throw new Error(errors.join('\n'))
      }),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('테스트 서버 시작 시간 초과')), 15_000)
      })
    ])
    return {
      address,
      close,
      setFailure: (value) => {
        failure = value
      },
      setDelay: (value) => {
        delay = value
      }
    }
  } catch (error) {
    await close()
    throw error
  } finally {
    clearTimeout(timer)
  }
}
