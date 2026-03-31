import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { getCsrfToken } from '@/lib/csrf'
import { userKeys } from '@/api/users'
import type { Comment, PaginatedPosts, Post, PostMedia } from '@/types/post'

export const postKeys = {
  feed: (sort: string) => ['posts', sort] as const,
  comments: (postId: number) => ['comments', postId] as const,
}

// ── Queries ──────────────────────────────────────────────────────────────────

export function useInfinitePostsQuery(sort: 'chrono' | 'trending' | 'following') {
  return useInfiniteQuery({
    queryKey: postKeys.feed(sort),
    queryFn: ({ pageParam = 1 }) =>
      apiClient<PaginatedPosts>(`/posts?sort=${sort}&page=${pageParam}`),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.pagination.hasMore ? last.pagination.page + 1 : undefined,
    staleTime: 1000 * 30,
    refetchInterval: 1000 * 60,
  })
}

export function useCommentsQuery(postId: number) {
  return useQuery({
    queryKey: postKeys.comments(postId),
    queryFn: () => apiClient<Comment[]>(`/posts/${postId}/comments`),
    staleTime: 1000 * 30,
  })
}

// ── Mutations ─────────────────────────────────────────────────────────────────

export function useUpdatePostMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ postId, content, videoUrl }: { postId: number; content: string; videoUrl?: string | null }) =>
      apiClient<Post>(`/posts/${postId}`, {
        method: 'PATCH',
        body: JSON.stringify({ content, videoUrl: videoUrl !== undefined ? (videoUrl || null) : undefined }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] })
    },
  })
}

export function useDeletePostMutation(userId?: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (postId: number) =>
      apiClient<void>(`/posts/${postId}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] })
      if (userId) queryClient.invalidateQueries({ queryKey: userKeys.posts(userId, 1) })
    },
  })
}

export function useCreatePostMutation(userId?: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ content, videoUrl }: { content: string; videoUrl?: string | null }) =>
      apiClient<Post>('/posts', {
        method: 'POST',
        body: JSON.stringify({ content, videoUrl: videoUrl || null }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] })
      if (userId) queryClient.invalidateQueries({ queryKey: userKeys.posts(userId, 1) })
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

export function useDeleteMediaMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ postId, mediaId }: { postId: number; mediaId: number }) =>
      apiClient<void>(`/posts/${postId}/media/${mediaId}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] })
    },
  })
}

export function useUploadMediaMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ postId, files }: { postId: number; files: File[] }) => {
      const formData = new FormData()
      files.forEach((file) => formData.append('files[]', file))

      const headers: Record<string, string> = {}
      const csrfToken = getCsrfToken()
      if (csrfToken) headers['X-CSRF-Token'] = csrfToken

      const res = await fetch(`/api/v1/posts/${postId}/media`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: formData,
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error ?? 'Erreur upload.')
      }

      return res.json() as Promise<PostMedia[]>
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] })
    },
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
      queryClient.invalidateQueries({ queryKey: postKeys.comments(postId) })
      queryClient.invalidateQueries({ queryKey: ['posts'] })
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
      queryClient.invalidateQueries({ queryKey: postKeys.comments(postId) })
      queryClient.invalidateQueries({ queryKey: ['posts'] })
    },
  })
}
