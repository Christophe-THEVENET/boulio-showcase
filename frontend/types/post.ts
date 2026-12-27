import type { PaginatedResponse } from '@/types/api'
import type { UserSummary } from '@/types/user'

export interface PostUser {
  id: number
  pseudo: string
  displayName: string
  avatar: string | null
  isFollowedByMe: boolean
  isBlockedByMe: boolean
}

export interface PostMedia {
  id: number
  filename: string
  originalName: string
  type: 'image' | 'document'
  mimeType: string
  size: number
  url: string
  position: number
  /** Dimensions d'une image, pour garder sa place avant qu'elle arrive ; null pour un document. */
  width: number | null
  height: number | null
}

export interface Post {
  id: number
  content: string
  likesCount: number
  commentsCount: number
  repostsCount: number
  isEdited: boolean
  isLiked: boolean
  isReposted: boolean
  createdAt: string
  user: PostUser
  medias: PostMedia[]
  videoUrl: string | null
  repostedBy: UserSummary | null
}

export interface Comment {
  id: number
  content: string
  createdAt: string
  user: UserSummary
  replies: Comment[]
}

export type PaginatedPosts = PaginatedResponse<Post>
