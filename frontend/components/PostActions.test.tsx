import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PostCard } from '@/components/PostCard'
import { buildPost, cesar } from '@/test/fixtures'
import { mockApi } from '@/test/mock-api'
import { renderWithRouter } from '@/test/render-with-router'

describe('PostActions', () => {
  it("compte le j'aime tout de suite, puis l'envoie", async () => {
    const api = mockApi()
    const { user } = renderWithRouter(<PostCard post={buildPost()} />, cesar)

    await user.click(await screen.findByRole('button', { name: "J'aime : 3" }))

    expect(screen.getByRole('button', { name: "J'aime : 4", pressed: true })).toBeInTheDocument()
    await waitFor(() => expect(api.calls).toContain('POST /posts/5/like'))
  })

  it('revient en arrière si le serveur refuse', async () => {
    const api = mockApi()
    api.fail = 'DELETE /posts/5/like'
    const { user } = renderWithRouter(<PostCard post={buildPost({ isLiked: true })} />, cesar)

    await user.click(await screen.findByRole('button', { name: "J'aime : 3" }))

    await waitFor(() => expect(api.calls).toContain(api.fail))
    expect(await screen.findByRole('button', { name: "J'aime : 3", pressed: true })).toBeInTheDocument()
  })

  it('envoie un visiteur se connecter, sans appeler le serveur', async () => {
    const api = mockApi()
    const { router, user } = renderWithRouter(<PostCard post={buildPost()} />)

    await user.click(await screen.findByRole('button', { name: "J'aime : 3" }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/auth/login'))
    expect(api.calls).toEqual([])
  })
})
