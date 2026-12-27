import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createMemoryHistory, createRootRoute, createRouter, RouterProvider } from '@tanstack/react-router'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useAuthStore } from '@/stores/auth-store'
import type { User } from '@/types/user'

/**
 * Monte un composant qui contient des liens ou des requêtes, vu par `viewer` (null : un visiteur). À
 * lire avec `findBy…` : le routeur se charge d'abord.
 */
export function renderWithRouter(ui: ReactNode, viewer: Partial<User> | null = null) {
  useAuthStore.setState({ user: viewer && ({ role: 'member', feedSort: 'chrono', ...viewer } as User) })

  const router = createRouter({
    routeTree: createRootRoute({ component: () => ui }),
    history: createMemoryHistory(),
  })
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )

  return { router, user: userEvent.setup() }
}
