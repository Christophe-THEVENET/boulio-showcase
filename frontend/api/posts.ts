import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { userKeys } from '@/api/users'
import type { Comment, PaginatedPosts, Post, PostMedia } from '@/types/post'
import type { FeedSort } from '@/types/user'

export const postKeys = {
  all: ['posts'] as const,
  feed: (sort: FeedSort) => ['posts', sort] as const,
  comments: (postId: number) => ['comments', postId] as const,
}

/** Ce qu'un membre écrit dans un post ; ses fichiers partent à part, une fois le post créé. */
interface PostDraft {
  content: string
  videoUrl: string | null
}

// ── Lectures ─────────────────────────────────────────────────────────────────

export function useInfinitePostsQuery(sort: FeedSort) {
  return useInfiniteQuery({
    queryKey: postKeys.feed(sort),
    queryFn: ({ pageParam }) =>
      apiClient<PaginatedPosts>(`/posts?sort=${sort}&page=${pageParam}`),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.pagination.hasMore ? last.pagination.page + 1 : undefined,
    staleTime: 1000 * 30,
    refetchInterval: 1000 * 60,
  })
}

/**
 * @param enabled Vrai une fois le volet ouvert. Chargés d'office, les commentaires partaient en une
 *                requête par carte dès l'affichage du fil, et les images attendaient derrière.
 */
export function useCommentsQuery(postId: number, enabled: boolean) {
  return useQuery({
    queryKey: postKeys.comments(postId),
    queryFn: () => apiClient<Comment[]>(`/posts/${postId}/comments`),
    staleTime: 1000 * 30,
    enabled,
  })
}

// ── Écritures ────────────────────────────────────────────────────────────────

export function useCreatePostMutation(userId?: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (draft: PostDraft) =>
      apiClient<Post>('/posts', { method: 'POST', body: JSON.stringify(draft) }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: postKeys.all })
      if (userId) void queryClient.invalidateQueries({ queryKey: userKeys.posts(userId, 1) })
    },
  })
}

export function useUpdatePostMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ postId, ...draft }: PostDraft & { postId: number }) =>
      apiClient<Post>(`/posts/${postId}`, { method: 'PATCH', body: JSON.stringify(draft) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: postKeys.all }),
  })
}

export function useDeletePostMutation(userId?: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (postId: number) =>
      apiClient<void>(`/posts/${postId}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: postKeys.all })
      if (userId) void queryClient.invalidateQueries({ queryKey: userKeys.posts(userId, 1) })
    },
  })
}

export function useLikeMutation() {
  return useMutation({
    mutationFn: (postId: number) =>
      apiClient<Post>(`/posts/${postId}/like`, { method: 'POST' }),
  })
}

export function useUnlikeMutation() {
  return useMutation({
    mutationFn: (postId: number) =>
      apiClient<Post>(`/posts/${postId}/like`, { method: 'DELETE' }),
  })
}

export function useRepostMutation() {
  return useMutation({
    mutationFn: (postId: number) =>
      apiClient<Post>(`/posts/${postId}/repost`, { method: 'POST' }),
  })
}

export function useUnrepostMutation() {
  return useMutation({
    mutationFn: (postId: number) =>
      apiClient<Post>(`/posts/${postId}/repost`, { method: 'DELETE' }),
  })
}

export function useUploadMediaMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ postId, files }: { postId: number; files: File[] }) => {
      const body = new FormData()
      files.forEach((file) => body.append('files[]', file))

      return apiClient<PostMedia[]>(`/posts/${postId}/media`, { method: 'POST', body })
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: postKeys.all }),
  })
}

export function useDeleteMediaMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ postId, mediaId }: { postId: number; mediaId: number }) =>
      apiClient<void>(`/posts/${postId}/media/${mediaId}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: postKeys.all }),
  })
}

export function useCreateCommentMutation(postId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (content: string) =>
      apiClient<Comment>(`/posts/${postId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: postKeys.comments(postId) })
      void queryClient.invalidateQueries({ queryKey: postKeys.all })
    },
  })
}

export function useCreateReplyMutation(postId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ content, parentId }: { content: string; parentId: number }) =>
      apiClient<Comment>(`/posts/${postId}/comments/${parentId}/replies`, {
        method: 'POST',
        body: JSON.stringify({ content }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: postKeys.comments(postId) })
      void queryClient.invalidateQueries({ queryKey: postKeys.all })
    },
  })
}
