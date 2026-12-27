import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PostCard } from '@/components/PostCard'
import { buildPost, cesar, fanny } from '@/test/fixtures'
import { mockApi } from '@/test/mock-api'
import { renderWithRouter } from '@/test/render-with-router'

const TRIGGER = { name: 'Options de la publication' }

describe('PostMenu', () => {
  it("n'apparaît que pour l'auteur", async () => {
    mockApi()
    renderWithRouter(<PostCard post={buildPost()} />, cesar)

    await screen.findByRole('article', { name: 'Fanny' })
    expect(screen.queryByRole('button', TRIGGER)).not.toBeInTheDocument()
  })

  it('se ferme avec Échap et rend le focus au bouton', async () => {
    mockApi()
    const { user } = renderWithRouter(<PostCard post={buildPost()} />, fanny)
    const trigger = await screen.findByRole('button', TRIGGER)

    await user.click(trigger)
    expect(screen.getByRole('button', { name: 'Modifier' })).toBeInTheDocument()
    await user.keyboard('{Escape}')

    expect(screen.queryByRole('button', { name: 'Modifier' })).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('ne supprime qu’après confirmation, le focus sur le choix sans risque', async () => {
    const api = mockApi()
    const { user } = renderWithRouter(<PostCard post={buildPost()} />, fanny)

    await user.click(await screen.findByRole('button', TRIGGER))
    await user.click(screen.getByRole('button', { name: 'Supprimer' }))
    expect(screen.getByRole('button', { name: 'Annuler' })).toHaveFocus()
    expect(api.calls).toEqual([])

    await user.click(screen.getByRole('button', { name: 'Confirmer' }))
    await waitFor(() => expect(api.calls).toEqual(['DELETE /posts/5']))
  })
})
