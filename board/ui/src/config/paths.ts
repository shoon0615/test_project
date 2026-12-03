const encodedId = (id: string) => encodeURIComponent(id)

/** 화면과 API의 경로 계약입니다. 검색 조건은 각 기능의 serializer가 담당합니다. */
export const paths = {
  home: '/',
  auth: { login: '/login', signup: '/signup' },
  posts: {
    detail: (id: string) => `/posts/${encodedId(id)}`,
    list: (query = '', page = 1) => {
      const params = new URLSearchParams()
      if (query) params.set('q', query)
      if (page > 1) params.set('page', String(page))
      return params.size ? `/?${params}` : '/'
    }
  },
  admin: {
    root: '/admin',
    login: (failed = false) => `/admin/login${failed ? '?error=1' : ''}`,
    post: (id: string) => `/admin/posts/${encodedId(id)}`
  },
  api: {
    posts: '/api/posts',
    post: (id: string) => `/api/posts/${encodedId(id)}`,
    auth: (action: 'login' | 'signup' | 'logout') => `/api/auth/${action}`,
    adminPosts: '/api/admin/posts',
    adminModeration: (id: string) => `/api/admin/posts/${encodedId(id)}/moderation`,
    adminSession: '/api/admin/session'
  }
} as const
