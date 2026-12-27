import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowUp, Loader2 } from 'lucide-react'
import { postKeys, useInfinitePostsQuery } from '@/api/posts'
import { useUpdateFeedSortMutation } from '@/api/users'
import { PostCard } from '@/components/PostCard'
import { PostCardSkeleton } from '@/components/PostCardSkeleton'
import { Button } from '@/components/ui/button'
import { useFeedMercure } from '@/hooks/useFeedMercure'
import { scrollBackToTopOf } from '@/lib/scroll'
import { useAuthStore } from '@/stores/auth-store'
import type { FeedSort } from '@/types/user'

/** Publications qui peuvent se voir dès l'arrivée, sur un téléphone. */
const FIRST_SCREEN_POSTS = 2

const SORT_LABELS: Record<FeedSort, string> = {
  chrono: 'Récents',
  trending: 'Tendances',
  following: 'Abonnements',
}

export function PostFeed() {
  const user = useAuthStore((s) => s.user)
  const [sort, setSort] = useState<FeedSort>(user?.feedSort ?? 'trending')
  const headerRef = useRef<HTMLElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const updateFeedSort = useUpdateFeedSortMutation()
  const queryClient = useQueryClient()
  const { newPostCount, reset: resetNewPosts } = useFeedMercure()
  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage } = useInfinitePostsQuery(sort)

  // « Abonnements » n'a de sens que pour un membre connecté
  const sorts: FeedSort[] = user ? ['chrono', 'trending', 'following'] : ['chrono', 'trending']
  const posts = data?.pages.flatMap((page) => page.data) ?? []

  function handleSortChange(newSort: FeedSort) {
    setSort(newSort)
    resetNewPosts()
    if (user) updateFeedSort.mutate(newSort)
  }

  function handleShowNewPosts() {
    void queryClient.invalidateQueries({ queryKey: postKeys.feed(sort) })
    resetNewPosts()
    if (headerRef.current) scrollBackToTopOf(headerRef.current)
  }

  // La page suivante se demande quand la fin de la liste arrive à l'écran
  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && hasNextPage && !isFetchingNextPage) void fetchNextPage()
      },
      { threshold: 0.1 },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  return (
    <section aria-labelledby="feed-heading">
      <header
        ref={headerRef}
        className="mb-4 flex scroll-mt-20 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between md:scroll-mt-6"
      >
        <h2 id="feed-heading" className="font-comfortaa text-lg font-bold text-boulio-text">
          Publications
        </h2>

        <div
          role="group"
          aria-label="Trier les publications"
          className="flex gap-1 self-start rounded-lg bg-boulio-card p-1 sm:self-auto"
        >
          {sorts.map((s) => (
            <Button
              key={s}
              type="button"
              variant={sort === s ? 'accent' : 'ghost'}
              size="xs"
              onClick={() => handleSortChange(s)}
              aria-pressed={sort === s}
            >
              {SORT_LABELS[s]}
            </Button>
          ))}
        </div>
      </header>

      <div aria-live="polite">
        {newPostCount > 0 && (
          <Button type="button" variant="chip" onClick={handleShowNewPosts} className="mb-3 w-full">
            <ArrowUp size={16} />
            {newPostCount === 1 ? '1 nouvelle publication' : `${newPostCount} nouvelles publications`}
          </Button>
        )}
      </div>

      <ul className="space-y-4" aria-busy={isLoading} aria-label="Fil des publications">
        {isLoading
          ? Array.from({ length: 3 }, (_, i) => (
              <li key={i}>
                <PostCardSkeleton />
              </li>
            ))
          : posts.map((post, i) => (
              <li key={post.id}>
                <PostCard post={post} isFirstScreen={i < FIRST_SCREEN_POSTS} />
              </li>
            ))}
      </ul>

      {!isLoading && posts.length === 0 && (
        <div className="mt-8 text-center font-lato">
          <p className="text-sm text-boulio-muted">
            {sort === 'following' ? 'Aucune publication de tes abonnements.' : 'Aucune publication pour le moment.'}
          </p>
          <p className="mt-1 text-xs text-boulio-muted">
            {sort === 'following'
              ? 'Suis des membres pour voir leurs publications ici.'
              : 'Sois le premier à partager quelque chose !'}
          </p>
        </div>
      )}

      <div ref={sentinelRef} className="mt-4 flex justify-center py-4">
        {isFetchingNextPage && (
          <span role="status">
            <Loader2 size={20} className="animate-spin text-boulio-muted" />
            <span className="sr-only">Chargement des publications suivantes…</span>
          </span>
        )}
      </div>
    </section>
  )
}
