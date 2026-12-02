import 'server-only'
import { randomUUID } from 'node:crypto'
import { postSchema, type Post, type PostInput, type PostAuthor } from '@/domain/posts/model'
import { getServerConfig } from '@/config/server'

async function requestPosts(path: string, options?: RequestInit): Promise<Response> {
  const baseUrl = getServerConfig().storageUrl
  return fetch(baseUrl + '/posts' + path, { ...options, cache: 'no-store' })
}

function jsonBody(method: 'POST' | 'PATCH', body: PostInput): RequestInit {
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

export async function listPosts(): Promise<Post[]> {
  const response = await requestPosts('')
  requireSuccess(response)
  const posts = postSchema.array().parse(await response.json())
  return posts.reverse()
}

export async function listPostPage(query: string, pageParam?: string) {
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
  const response = await requestPost(id)
  return response ? postSchema.parse(await response.json()) : undefined
}

export async function createPost(input: PostInput, author: PostAuthor): Promise<Post> {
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

export async function updatePost(id: string, input: PostInput): Promise<Post | undefined> {
  const response = await requestPost(id, jsonBody('PATCH', input))
  return response ? postSchema.parse(await response.json()) : undefined
}

export async function removePost(id: string): Promise<boolean> {
  const response = await requestPost(id, { method: 'DELETE' })
  if (!response) return false
  // json-server는 삭제 결과를 본문으로 보내므로 연결을 재사용할 수 있게 읽는다.
  await response.text()
  return true
}
