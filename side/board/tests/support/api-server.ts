import { setupServer } from 'msw/node'

/** 허용할 API 응답은 각 테스트에서 선언합니다. 실제 서버·DB로 우회하지 않습니다. */
export const apiServer = setupServer()
export const adminPostsUrl = 'http://localhost:3000/api/admin/posts'
