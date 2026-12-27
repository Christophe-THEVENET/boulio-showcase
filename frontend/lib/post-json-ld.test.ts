import { describe, expect, it } from 'vitest'
import { buildPostJsonLd } from '@/lib/post-json-ld'
import { buildPost } from '@/test/fixtures'

describe('buildPostJsonLd', () => {
  it('décrit ce que la carte affiche, avec des adresses complètes', () => {
    expect(JSON.parse(buildPostJsonLd(buildPost()))).toMatchObject({
      '@type': 'SocialMediaPosting',
      headline: 'Concours dimanche',
      author: { name: 'Fanny', url: `${window.location.origin}/membres/fanny` },
      // Le document joint n'est pas une image
      image: [`${window.location.origin}/storage/boules.webp`],
      commentCount: 1,
    })
  })

  it('ne laisse pas le texte d’un membre refermer la balise script', () => {
    const content = 'Gagné </script><script>alert(1)</script>'
    const json = buildPostJsonLd(buildPost({ content }))

    expect(json).not.toContain('<')
    expect(JSON.parse(json).articleBody).toBe(content)
  })
})
