import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PostCard } from '@/components/PostCard'
import { buildPost, fanny } from '@/test/fixtures'
import { mockApi } from '@/test/mock-api'
import { renderWithRouter } from '@/test/render-with-router'

async function openComments() {
  const api = mockApi()
  const { user } = renderWithRouter(<PostCard post={buildPost()} />, fanny)
  const toggle = await screen.findByRole('button', { name: 'Commentaires : 1' })
  expect(api.calls).toEqual([])

  await user.click(toggle)
  await screen.findByText('Super')

  return { api, user, field: screen.getByLabelText('Écrivez un commentaire') }
}

describe('PostComments', () => {
  it("ne charge les commentaires qu'à l'ouverture et place le curseur dans le champ", async () => {
    const { api, field } = await openComments()

    expect(api.calls).toEqual(['GET /posts/5/comments'])
    expect(field).toHaveFocus()
  })

  it('envoie avec Entrée et met le compteur à jour', async () => {
    const { api, user } = await openComments()

    await user.keyboard('Allez !{Enter}')

    expect(await screen.findByRole('button', { name: 'Commentaires : 2' })).toBeInTheDocument()
    expect(api.bodies).toEqual([{ content: 'Allez !' }])
  })

  it('répond à un commentaire et montre les réponses', async () => {
    const { api, user } = await openComments()

    await user.click(screen.getByRole('button', { name: 'Répondre' }))
    expect(screen.getByLabelText('Répondre à César')).toHaveFocus()
    await user.keyboard('Oui{Enter}')
    await waitFor(() => expect(api.calls).toContain('POST /posts/5/comments/7/replies'))

    await user.click(screen.getByRole('button', { name: '1 réponse' }))
    expect(screen.getByText('Merci')).toBeInTheDocument()
  })

  it("garde le texte et relie l'erreur au champ quand l'envoi échoue", async () => {
    const { api, user, field } = await openComments()
    api.fail = 'POST /posts/5/comments'

    await user.keyboard('Raté{Enter}')

    await waitFor(() => expect(field).toHaveAccessibleDescription(/échoué/))
    expect(field).toHaveValue('Raté')
  })
})
