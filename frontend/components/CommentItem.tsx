import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useCreateReplyMutation } from '@/api/posts'
import { CommentForm } from '@/components/CommentForm'
import { ReportButton } from '@/components/ReportButton'
import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/ui/user-avatar'
import { formatPostDate } from '@/lib/post-date'
import { useAuthStore } from '@/stores/auth-store'
import type { Comment } from '@/types/post'

interface CommentItemProps {
  comment: Comment
  postId: number
  /** Une réponse n'en reçoit pas d'autre : un seul niveau. */
  isReply?: boolean
  onReplySuccess?: () => void
}

export function CommentItem({ comment, postId, isReply = false, onReplySuccess }: CommentItemProps) {
  const [showReplyForm, setShowReplyForm] = useState(false)
  const [showReplies, setShowReplies] = useState(false)
  const replyMutation = useCreateReplyMutation(postId)
  const currentUser = useAuthStore((s) => s.user)

  const { user, replies } = comment
  const repliesId = `comment-${comment.id}-replies`

  async function handleReply(content: string) {
    await replyMutation.mutateAsync({ content, parentId: comment.id })
    setShowReplyForm(false)
    onReplySuccess?.()
  }

  return (
    <li className="mt-1 flex gap-2">
      <Link
        to="/membres/$pseudo"
        params={{ pseudo: user.pseudo }}
        aria-label={`Profil de ${user.displayName}`}
        className="shrink-0"
      >
        <UserAvatar user={user} size="sm" />
      </Link>
      <div className="flex-1">
        <article className="rounded-lg bg-boulio-card px-3 py-2">
          <p className="text-xs font-lato leading-relaxed text-boulio-text/90">
            <Link
              to="/membres/$pseudo"
              params={{ pseudo: user.pseudo }}
              rel="author"
              className="mr-1 font-semibold text-boulio-primary hover:underline"
            >
              {user.displayName}
            </Link>
            {comment.content}
          </p>
          <footer className="mt-1.5 flex items-center gap-3">
            <time dateTime={comment.createdAt} className="text-caption font-lato text-boulio-muted">
              {formatPostDate(comment.createdAt)}
            </time>
            {!isReply && currentUser && (
              <Button
                type="button"
                variant="action"
                tone="primary"
                size="inline"
                onClick={() => setShowReplyForm((v) => !v)}
                aria-expanded={showReplyForm}
                className="text-caption font-bold"
              >
                {showReplyForm ? 'Annuler' : 'Répondre'}
              </Button>
            )}
            {replies.length > 0 && (
              <Button
                type="button"
                variant="action"
                tone="primary"
                size="inline"
                onClick={() => setShowReplies((v) => !v)}
                aria-expanded={showReplies}
                aria-controls={repliesId}
                className="text-caption font-bold"
              >
                {showReplies ? 'Masquer les réponses' : `${replies.length} réponse${replies.length > 1 ? 's' : ''}`}
              </Button>
            )}
            {currentUser && currentUser.id !== user.id && (
              <ReportButton targetType="comment" targetId={comment.id} />
            )}
          </footer>
        </article>

        {showReplyForm && (
          <div className="mt-2">
            <CommentForm
              label={`Répondre à ${user.displayName}`}
              submitLabel="Envoyer la réponse"
              isShown
              onSend={handleReply}
            />
          </div>
        )}

        {showReplies && (
          <ul id={repliesId} className="ml-1 mt-2 space-y-1 border-l-2 border-boulio-primary/30 pl-3">
            {replies.map((reply) => (
              <CommentItem key={reply.id} comment={reply} postId={postId} isReply />
            ))}
          </ul>
        )}
      </div>
    </li>
  )
}
