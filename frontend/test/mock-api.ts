import { http, HttpResponse } from 'msw'
import { server } from '@/test/msw/server'
import type { Post } from '@/types/post'
import { buildPost, comment } from './fixtures'

/**
 * Fausse API : elle retient ce que l'écran lui demande. `fail` nomme une demande à refuser
 * (« POST /posts/5/like ») pour vérifier ce que voit le membre quand le serveur dit non.
 */
export function mockApi(posts: Post[] = [buildPost()]) {
  const api = { calls: [] as string[], bodies: [] as unknown[], fail: null as string | null }

  server.use(
    http.all('*/api/v1/*', async ({ request }) => {
      const call = `${request.method} ${new URL(request.url).pathname.replace('/api/v1', '')}`
      api.calls.push(call)
      if (call === api.fail) {
        return HttpResponse.json({ title: 'Données invalides', status: 422 }, { status: 422 })
      }

      if (request.headers.get('content-type')?.includes('json')) {
        const body = await request.text()
        if (body) api.bodies.push(JSON.parse(body))
      }

      if (call === 'GET /posts') {
        const pagination = { page: 1, perPage: 20, total: posts.length, totalPages: 1, hasMore: false }
        return HttpResponse.json({ data: posts, pagination })
      }
      if (call.endsWith('/comments') && request.method === 'GET') return HttpResponse.json([comment])
      if (request.method === 'DELETE') return new HttpResponse(null, { status: 204 })

      return HttpResponse.json(posts[0])
    }),
  )

  return api
}
