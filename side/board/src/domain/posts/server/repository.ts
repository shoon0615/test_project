import 'server-only'
import { randomUUID } from 'node:crypto'
import {
  postSchema,
  storedPostSchema,
  type StoredPost,
  type Post,
  type PostInput,
  type PostAuthor
} from '@/domain/posts/model'
import { getServerConfig } from '@/config/server'
import { getDatabase, postgresEnabled } from '@/domain/database'
import { createPostRepository } from './postgres-repository'

async function requestPosts(path: string, options?: RequestInit): Promise<Response> {
  const baseUrl = getServerConfig().storageUrl
  return fetch(baseUrl + '/posts' + path, { ...options, cache: 'no-store' })
}

function jsonBody(method: 'POST' | 'PATCH', body: unknown): RequestInit {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }
}

function requireSuccess(response: Response): void {
  if (!response.ok) throw new Error(`json-server 요청 실패 (${response.status})`)
}

async function requestPost(id: string, options?: RequestInit): Promise<Response | undefined> {
  // URL이 점 경로를 해석하기 전에 존재할 수 없는 ID를 걸러낸다.
  if (id === '.' || id === '..') return undefined

  const response = await requestPosts('/' + encodeURIComponent(id), options)
  if (response.status === 404) return undefined
  requireSuccess(response)
  return response
}

export async function listStoredPosts(): Promise<StoredPost[]> {
  if (postgresEnabled()) {
    throw new Error('DB 운영 목록은 페이지 조회를 사용해야 합니다.')
  }
  const response = await requestPosts('')
  requireSuccess(response)
  const posts = storedPostSchema.array().parse(await response.json())
  return posts.reverse()
}

/** FO에는 공개 글의 기존 계약만 반환해 운영 정보 유출을 방지합니다. */
export async function listPosts(): Promise<Post[]> {
  if (postgresEnabled()) return createPostRepository(getDatabase()).list()
  return (await listStoredPosts())
    .filter((post) => post.visibility === 'public')
    .map((post) => postSchema.parse(post))
}

export async function listPostPage(query: string, pageParam?: string) {
  if (postgresEnabled()) {
    const result = await createPostRepository(getDatabase()).page({
      q: query.trim(),
      page: pageParam && /^\d+$/.test(pageParam) ? Number(pageParam) : 1
    })
    return {
      posts: result.posts,
      page: result.page,
      pageSize: 5,
      totalPosts: result.total,
      totalPages: result.totalPages
    }
  }
  const search = query.trim().toLowerCase()
  const pageSize = 5
  const matches = (await listPosts())
    .filter((post) => post.title.toLowerCase().includes(search))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const totalPosts = matches.length
  const totalPages = Math.ceil(totalPosts / pageSize)
  const requestedPage = pageParam && /^\d+$/.test(pageParam) ? Number(pageParam) : 1
  const page = Math.max(1, Math.min(requestedPage, totalPages))
  const start = (page - 1) * pageSize

  return { posts: matches.slice(start, start + pageSize), page, pageSize, totalPosts, totalPages }
}

export async function findPost(id: string): Promise<Post | undefined> {
  if (postgresEnabled()) return createPostRepository(getDatabase()).find(id)
  const post = await findStoredPost(id)
  return post?.visibility === 'public' ? postSchema.parse(post) : undefined
}

export async function findStoredPost(id: string): Promise<StoredPost | undefined> {
  if (postgresEnabled()) return createPostRepository(getDatabase()).findStored(id)
  const response = await requestPost(id)
  return response ? storedPostSchema.parse(await response.json()) : undefined
}

export async function patchStoredPost(id: string, patch: Partial<StoredPost>) {
  const response = await requestPost(id, jsonBody('PATCH', patch))
  return response ? storedPostSchema.parse(await response.json()) : undefined
}

const writes = new Map<string, Promise<void>>()

/** 단일 프로세스의 글별 변경을 직렬화합니다. 분산 잠금이나 DB 트랜잭션은 아닙니다. */
export async function withPostLock<Result>(
  id: string,
  operation: () => Promise<Result>
): Promise<Result> {
  const previous = writes.get(id) ?? Promise.resolve()
  let release!: () => void
  const current = new Promise<void>((resolve) => {
    release = resolve
  })
  writes.set(id, current)
  await previous
  try {
    return await operation()
  } finally {
    release()
    if (writes.get(id) === current) writes.delete(id)
  }
}

export async function createPost(input: PostInput, author: PostAuthor): Promise<Post> {
  if (postgresEnabled()) return createPostRepository(getDatabase()).create(input, author)
  const post = {
    id: randomUUID(),
    ...input,
    createdAt: new Date().toISOString(),
    authorId: author.id,
    authorName: author.displayName
  }
  const response = await requestPosts('', jsonBody('POST', post))
  requireSuccess(response)
  return postSchema.parse(await response.json())
}

export async function updatePost(
  id: string,
  input: PostInput,
  memberId: string
): Promise<Post | undefined> {
  if (postgresEnabled()) return createPostRepository(getDatabase()).update(id, input, memberId)
  return withPostLock(id, async () => {
    if (!(await findPost(id))) return undefined
    const response = await requestPost(id, jsonBody('PATCH', input))
    return response ? postSchema.parse(await response.json()) : undefined
  })
}

export async function removePost(id: string, memberId: string): Promise<boolean> {
  if (postgresEnabled()) return createPostRepository(getDatabase()).remove(id, memberId)
  return withPostLock(id, async () => {
    if (!(await findPost(id))) return false
    const response = await requestPost(id, { method: 'DELETE' })
    if (!response) return false
    // json-server는 삭제 결과를 본문으로 보내므로 연결을 재사용할 수 있게 읽는다.
    await response.text()
    return true
  })
}
