import type { Post } from '@/types/post'

const absoluteUrl = (path: string) => new URL(path, window.location.origin).href

const counter = (action: string, count: number) => ({
  '@type': 'InteractionCounter',
  interactionType: `https://schema.org/${action}`,
  userInteractionCount: count,
})

/**
 * Données structurées schema.org d'un post, limitées à ce que sa carte affiche : auteur, date, texte,
 * médias et compteurs.
 */
export function buildPostJsonLd(post: Post): string {
  const postUrl = absoluteUrl(`/posts/${post.id}`)
  const images = post.medias.filter((m) => m.type === 'image').map((m) => absoluteUrl(m.url))

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SocialMediaPosting',
    '@id': postUrl,
    url: postUrl,
    // 110 caractères au plus (recommandation Google)
    headline: post.content.slice(0, 110),
    articleBody: post.content,
    datePublished: post.createdAt,
    inLanguage: 'fr-FR',
    author: {
      '@type': 'Person',
      name: post.user.displayName,
      alternateName: post.user.pseudo,
      url: absoluteUrl(`/membres/${post.user.pseudo}`),
      ...(post.user.avatar && { image: absoluteUrl(post.user.avatar) }),
    },
    ...(images.length > 0 && { image: images }),
    ...(post.videoUrl && { video: { '@type': 'VideoObject', url: post.videoUrl } }),
    commentCount: post.commentsCount,
    interactionStatistic: [
      counter('LikeAction', post.likesCount),
      counter('CommentAction', post.commentsCount),
      counter('ShareAction', post.repostsCount),
    ],
  }

  // `<` échappé : le texte d'un membre ne peut pas refermer la balise script
  return JSON.stringify(jsonLd).replace(/</g, '\\u003c')
}
