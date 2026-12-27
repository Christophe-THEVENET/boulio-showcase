import { screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PostCard } from '@/components/PostCard'
import { buildPost, fanny } from '@/test/fixtures'
import { mockApi } from '@/test/mock-api'
import { renderWithRouter } from '@/test/render-with-router'

// jsdom ne sait pas fabriquer l'adresse locale d'un fichier
beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:apercu')
  URL.revokeObjectURL = vi.fn()
})

async function openForm() {
  const api = mockApi()
  const { user } = renderWithRouter(<PostCard post={buildPost()} />, fanny)
  await user.click(await screen.findByRole('button', { name: 'Options de la publication' }))
  await user.click(screen.getByRole('button', { name: 'Modifier' }))

  return { api, user, content: screen.getByLabelText('Contenu du post') }
}

describe('PostEditForm', () => {
  it('refuse un post vide', async () => {
    const { user, content } = await openForm()

    await user.clear(content)

    expect(screen.getByRole('button', { name: 'Enregistrer' })).toBeDisabled()
  })

  it("signale une vidéo d'un site non reconnu, sur le champ lui-même", async () => {
    const { user } = await openForm()

    await user.click(screen.getByRole('button', { name: /Ajouter une vidéo/ }))
    const video = screen.getByLabelText('Vidéo YouTube ou Dailymotion')
    await user.type(video, 'https://exemple.fr')

    expect(video).toBeInvalid()
    expect(video).toHaveAccessibleDescription(/non reconnue/)
  })

  it('enregistre le texte, retire une image et en joint un document', async () => {
    const { api, user, content } = await openForm()

    await user.clear(content)
    await user.type(content, 'Nouveau texte')
    await user.click(screen.getByRole('button', { name: "Retirer l'image boules.jpg" }))
    const plan = new File(['plan'], 'plan.pdf', { type: 'application/pdf' })
    await user.upload(screen.getByLabelText('Document à joindre'), plan)
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

    await waitFor(() => expect(screen.queryByLabelText('Contenu du post')).not.toBeInTheDocument())
    expect(api.bodies).toEqual([{ content: 'Nouveau texte', videoUrl: null }])
    expect(api.calls).toEqual(
      expect.arrayContaining(['PATCH /posts/5', 'DELETE /posts/5/media/9', 'POST /posts/5/media']),
    )
  })
})
