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
}

export interface RepostedBy {
  id: number
  pseudo: string
  displayName: string
  avatar: string | null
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
  repostedBy: RepostedBy | null
}

export interface Comment {
  id: number
  content: string
  createdAt: string
  user: PostUser
  replies: Comment[]
}

export interface PaginatedPosts {
  data: Post[]
  pagination: {
    page: number
    perPage: number
    total: number
    totalPages: number
    hasMore: boolean
  }
}
