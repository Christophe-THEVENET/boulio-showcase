import type { Comment, Post, PostMedia, PostUser } from '@/types/post'

export const fanny: PostUser = {
  id: 1,
  pseudo: 'fanny',
  displayName: 'Fanny',
  avatar: null,
  isFollowedByMe: false,
  isBlockedByMe: false,
}

export const cesar: PostUser = { ...fanny, id: 2, pseudo: 'cesar', displayName: 'César' }

export const photo: PostMedia = {
  id: 9,
  filename: 'boules.webp',
  originalName: 'boules.jpg',
  type: 'image',
  mimeType: 'image/webp',
  size: 1200,
  url: '/storage/boules.webp',
  position: 0,
  width: 800,
  height: 600,
}

export const rules: PostMedia = {
  ...photo,
  id: 10,
  filename: 'reglement.pdf',
  originalName: 'reglement.pdf',
  type: 'document',
  mimeType: 'application/pdf',
  url: '/storage/reglement.pdf',
  width: null,
  height: null,
}

export function buildPost(over: Partial<Post> = {}): Post {
  return {
    id: 5,
    content: 'Concours dimanche',
    likesCount: 3,
    commentsCount: 1,
    repostsCount: 0,
    isEdited: false,
    isLiked: false,
    isReposted: false,
    createdAt: '2026-12-01T10:00:00+00:00',
    user: fanny,
    medias: [photo, rules],
    videoUrl: null,
    repostedBy: null,
    ...over,
  }
}

export const comment: Comment = {
  id: 7,
  content: 'Super',
  createdAt: '2026-12-02T10:00:00+00:00',
  user: cesar,
  replies: [{ id: 8, content: 'Merci', createdAt: '2026-12-02T11:00:00+00:00', user: fanny, replies: [] }],
}
