import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useInfinitePostsQuery, postKeys } from '@/api/posts'
import { useUpdateFeedSortMutation } from '@/api/users'
import { useAuthStore } from '@/stores/auth-store'
import { useFeedMercure } from '@/hooks/useFeedMercure'
import { PostCard } from './PostCard'
import { Loader2, ArrowUp } from 'lucide-react'

type Sort = 'chrono' | 'trending' | 'following'

function PostCardSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse rounded-xl bg-boulio-card p-4">
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 rounded-full bg-boulio-surface" />
        <div className="space-y-1.5">
          <div className="h-3 w-24 rounded bg-boulio-surface" />
          <div className="h-2.5 w-16 rounded bg-boulio-surface" />
        </div>
      </div>
      <div className="mt-3 space-y-2">
        <div className="h-3 w-full rounded bg-boulio-surface" />
        <div className="h-3 w-4/5 rounded bg-boulio-surface" />
        <div className="h-3 w-3/5 rounded bg-boulio-surface" />
      </div>
      <div className="mt-4 flex gap-5">
        <div className="h-4 w-10 rounded bg-boulio-surface" />
        <div className="h-4 w-10 rounded bg-boulio-surface" />
        <div className="h-4 w-10 rounded bg-boulio-surface" />
      </div>
    </div>
  )
}

export function PostFeed() {
  const user = useAuthStore((s) => s.user)
  const [sort, setSort] = useState<Sort>(user?.feedSort ?? 'trending')
  const sentinelRef = useRef<HTMLDivElement>(null)
  const updateFeedSort = useUpdateFeedSortMutation()
  const queryClient = useQueryClient()
  const { newPostCount, reset: resetNewPosts } = useFeedMercure()

  function handleSortChange(newSort: Sort) {
    setSort(newSort)
    resetNewPosts()
    if (user) {
      updateFeedSort.mutate(newSort)
    }
  }

  // Reset scroll au changement de tri
  useEffect(() => {
    document.querySelector<HTMLElement>('main.scrollbar-feed')?.scrollTo({ top: 0 })
  }, [sort])

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfinitePostsQuery(sort)

  // IntersectionObserver sur le sentinel
  useEffect(() => {
    const el = sentinelRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage()
        }
      },
      { threshold: 0.1 },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const posts = data?.pages.flatMap((p) => p.data) ?? []
  const isEmpty = !isLoading && posts.length === 0

  return (
    <section aria-labelledby="feed-heading">
      {/* Header */}
      <header className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 id="feed-heading" className="font-comfortaa text-lg font-bold text-boulio-text">
          Publications
        </h2>

        <div role="group" aria-label="Trier les publications" className="flex gap-1 rounded-lg bg-boulio-card p-1 self-start sm:self-auto">
          {(['chrono', 'trending', ...(user ? ['following' as const] : [])] as Sort[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => handleSortChange(s)}
              aria-pressed={sort === s}
              className={
                sort === s
                  ? 'cursor-pointer rounded-md bg-boulio-primary px-3 py-1.5 text-xs font-bold font-lato text-boulio-base transition-colors'
                  : 'cursor-pointer rounded-md px-3 py-1.5 text-xs font-lato text-boulio-muted transition-colors hover:text-boulio-text'
              }
            >
              {s === 'chrono' ? 'Récents' : s === 'trending' ? 'Tendances' : 'Abonnements'}
            </button>
          ))}
        </div>
      </header>

      {/* Bandeau nouveaux posts */}
      {newPostCount > 0 && (
        <button
          type="button"
          onClick={() => {
            void queryClient.invalidateQueries({ queryKey: postKeys.feed(sort) })
            resetNewPosts()
            document.querySelector<HTMLElement>('main.scrollbar-feed')?.scrollTo({ top: 0, behavior: 'smooth' })
          }}
          className="mb-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-boulio-primary/20 py-2.5 text-sm font-semibold text-boulio-primary transition-colors hover:bg-boulio-primary/30"
        >
          <ArrowUp size={16} aria-hidden="true" />
          {newPostCount === 1
            ? '1 nouvelle publication'
            : `${newPostCount} nouvelles publications`}
        </button>
      )}

      {/* Posts */}
      <ul
        className="space-y-4"
        aria-busy={isLoading}
        aria-label="Fil des publications"
      >
        {isLoading
          ? Array.from({ length: 3 }).map((_, i) => (
              <li key={i}>
                <PostCardSkeleton />
              </li>
            ))
          : posts.map((post) => (
              <li key={post.id}>
                <PostCard post={post} />
              </li>
            ))}
      </ul>

      {/* État vide */}
      {isEmpty && (
        <div className="mt-8 text-center">
          <p className="font-lato text-sm text-boulio-muted">
            {sort === 'following'
              ? 'Aucune publication de tes abonnements.'
              : 'Aucune publication pour le moment.'}
          </p>
          <p className="mt-1 font-lato text-xs text-boulio-muted/60">
            {sort === 'following'
              ? 'Suis des membres pour voir leurs publications ici.'
              : 'Sois le premier à partager quelque chose !'}
          </p>
        </div>
      )}

      {/* Sentinel + spinner page suivante */}
      <div ref={sentinelRef} className="mt-4 flex justify-center py-4">
        {isFetchingNextPage && (
          <span role="status">
            <Loader2 size={20} className="animate-spin text-boulio-muted" aria-hidden="true" />
            <span className="sr-only">Chargement des publications suivantes…</span>
          </span>
        )}
      </div>
    </section>
  )
}
