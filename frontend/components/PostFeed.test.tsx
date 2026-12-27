import { act, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PostFeed } from '@/components/PostFeed'
import type { MercureSubscription } from '@/lib/mercure'
import { buildPost, cesar, fanny } from '@/test/fixtures'
import { mockApi } from '@/test/mock-api'
import { renderWithRouter } from '@/test/render-with-router'

/** Faux temps réel : le test joue le rôle du serveur Mercure. */
let announce: (data: { authorId: number }) => void

vi.mock('@/lib/mercure', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/mercure')>()),
  subscribeMercure: ({ onEvent }: MercureSubscription) => {
    announce = (data) => onEvent('feed/new-post', data)
    return () => {}
  },
}))

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} })
  window.scrollTo = vi.fn()
})

const sortNames = () =>
  within(screen.getByRole('group', { name: 'Trier les publications' }))
    .getAllByRole('button')
    .map((button) => button.textContent)

describe('PostFeed', () => {
  it('ne propose pas ses abonnements à un visiteur', async () => {
    mockApi()
    renderWithRouter(<PostFeed />)

    await screen.findByRole('article', { name: 'Fanny' })
    expect(sortNames()).toEqual(['Récents', 'Tendances'])
    expect(screen.queryByRole('button', { name: 'Suivre' })).not.toBeInTheDocument()
  })

  it('retient le tri choisi par le membre', async () => {
    const api = mockApi()
    const { user } = renderWithRouter(<PostFeed />, fanny)
    await screen.findByRole('article', { name: 'Fanny' })

    await user.click(screen.getByRole('button', { name: 'Tendances' }))

    expect(screen.getByRole('button', { name: 'Tendances' })).toHaveAttribute('aria-pressed', 'true')
    await waitFor(() => expect(api.bodies).toContainEqual({ feedSort: 'trending' }))
  })

  it('suit un auteur depuis sa publication', async () => {
    const api = mockApi([buildPost({ user: cesar })])
    const { user } = renderWithRouter(<PostFeed />, fanny)

    await user.click(await screen.findByRole('button', { name: 'Suivre' }))

    await waitFor(() => expect(api.calls).toContain('POST /users/2/follow'))
  })

  it('annonce les publications des autres, chargées seulement à la demande', async () => {
    const api = mockApi()
    const { user } = renderWithRouter(<PostFeed />, fanny)
    await screen.findByRole('article', { name: 'Fanny' })

    act(() => announce({ authorId: fanny.id }))
    act(() => announce({ authorId: cesar.id }))
    expect(api.calls).toEqual(['GET /posts'])

    await user.click(screen.getByRole('button', { name: '1 nouvelle publication' }))
    await waitFor(() => expect(api.calls).toEqual(['GET /posts', 'GET /posts']))
  })
})
