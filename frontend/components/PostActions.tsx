import { useNavigate } from '@tanstack/react-router'
import { Heart, MessageCircle, Repeat2 } from 'lucide-react'
import { useLikeMutation, useRepostMutation, useUnlikeMutation, useUnrepostMutation } from '@/api/posts'
import { ReportButton } from '@/components/ReportButton'
import { Button } from '@/components/ui/button'
import { Tooltip } from '@/components/ui/tooltip'
import { useOptimisticToggle } from '@/hooks/useOptimisticToggle'
import { useAuthStore } from '@/stores/auth-store'
import type { Post } from '@/types/post'

interface PostActionsProps {
  post: Post
  commentsCount: number
  /** `id` du volet de commentaires que le bouton ouvre. */
  commentsId: string
  areCommentsOpen: boolean
  onToggleComments: () => void
}

/** Réactions à une publication : j'aime, commentaires, repartage, signalement. */
export function PostActions({ post, commentsCount, commentsId, areCommentsOpen, onToggleComments }: PostActionsProps) {
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.user)

  const like = useOptimisticToggle({
    postId: post.id,
    isActive: post.isLiked,
    count: post.likesCount,
    activate: useLikeMutation(),
    deactivate: useUnlikeMutation(),
  })
  const repost = useOptimisticToggle({
    postId: post.id,
    isActive: post.isReposted,
    count: post.repostsCount,
    activate: useRepostMutation(),
    deactivate: useUnrepostMutation(),
  })

  function react(toggle: () => void) {
    if (currentUser) toggle()
    else void navigate({ to: '/auth/login' })
  }

  return (
    <footer className="mt-4 flex items-center gap-5">
      <Tooltip label={like.isActive ? 'Retirer le like' : 'Liker'} className="z-10">
        <Button
          type="button"
          variant="action"
          tone="danger"
          size="inline"
          onClick={() => react(like.toggle)}
          aria-pressed={like.isActive}
          aria-label={`J'aime : ${like.count}`}
        >
          <Heart
            size={16}
            fill={like.isActive ? 'currentColor' : 'none'}
            className={like.isActive ? 'text-boulio-danger-light' : undefined}
          />
          {like.count}
        </Button>
      </Tooltip>

      <Tooltip label={areCommentsOpen ? 'Masquer les commentaires' : 'Commentaires'} className="z-10">
        <Button
          type="button"
          variant="action"
          tone="primary"
          size="inline"
          onClick={onToggleComments}
          aria-expanded={areCommentsOpen}
          aria-controls={commentsId}
          aria-label={`Commentaires : ${commentsCount}`}
        >
          <MessageCircle
            size={16}
            fill={areCommentsOpen ? 'currentColor' : 'none'}
            className={areCommentsOpen ? 'text-boulio-primary' : undefined}
          />
          {commentsCount}
        </Button>
      </Tooltip>

      <Tooltip label={repost.isActive ? 'Annuler le repartage' : 'Repartager'} className="z-10">
        <Button
          type="button"
          variant="action"
          tone="success"
          size="inline"
          onClick={() => react(repost.toggle)}
          aria-pressed={repost.isActive}
          aria-label={`Repartager : ${repost.count}`}
        >
          <Repeat2 size={16} className={repost.isActive ? 'text-boulio-success' : undefined} />
          {repost.count}
        </Button>
      </Tooltip>

      {currentUser && currentUser.id !== post.user.id && (
        <div className="ml-auto">
          <ReportButton targetType="post" targetId={post.id} />
        </div>
      )}
    </footer>
  )
}
