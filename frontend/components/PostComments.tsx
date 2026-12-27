import { Link } from '@tanstack/react-router'
import { ChevronUp } from 'lucide-react'
import { useCommentsQuery, useCreateCommentMutation } from '@/api/posts'
import { CommentForm } from '@/components/CommentForm'
import { CommentItem } from '@/components/CommentItem'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/stores/auth-store'
import { cn } from '@/lib/utils'

interface PostCommentsProps {
  id: string
  postId: number
  isOpen: boolean
  onClose: () => void
  /** Un commentaire ou une réponse vient d'être publié. */
  onCommentAdded: () => void
}

/** Volet des commentaires d'une publication. Ils ne sont demandés au serveur qu'à son ouverture. */
export function PostComments({ id, postId, isOpen, onClose, onCommentAdded }: PostCommentsProps) {
  const currentUser = useAuthStore((s) => s.user)
  const { data: comments = [], isLoading } = useCommentsQuery(postId, isOpen)
  const commentMutation = useCreateCommentMutation(postId)

  async function handleComment(content: string) {
    await commentMutation.mutateAsync(content)
    onCommentAdded()
  }

  return (
    <div
      className={cn(
        'grid transition-[grid-template-rows] duration-300 ease-in-out motion-reduce:transition-none',
        isOpen ? 'grid-rows-(--rows-open)' : 'grid-rows-(--rows-closed)',
      )}
    >
      {/* `inert` retire le volet replié du parcours clavier et de l'arbre d'accessibilité */}
      <div className="overflow-hidden" inert={!isOpen}>
        <section id={id} aria-label="Commentaires du post" className="border-t border-boulio-primary/10 px-4 pb-1 pt-3">
          <div className="mb-3">
            {currentUser ? (
              <CommentForm
                label="Écrivez un commentaire"
                submitLabel="Publier le commentaire"
                isShown={isOpen}
                onSend={handleComment}
              />
            ) : (
              <p className="rounded-lg bg-boulio-surface px-4 py-3 text-center text-xs font-lato text-boulio-muted">
                <Link to="/auth/login" className="font-semibold text-boulio-primary hover:underline">
                  Connectez-vous
                </Link>{' '}
                pour laisser un commentaire.
              </p>
            )}
          </div>

          <div aria-busy={isLoading} className="max-h-120 overflow-y-auto rounded-lg bg-boulio-surface/40 p-2">
            {isLoading && (
              <p role="status" className="py-4 text-center text-xs font-lato text-boulio-muted">
                Chargement des commentaires…
              </p>
            )}
            {!isLoading && comments.length === 0 && (
              <p className="py-4 text-center text-xs font-lato text-boulio-muted">Aucun commentaire pour l'instant.</p>
            )}
            {comments.length > 0 && (
              <ol className="space-y-3">
                {comments.map((comment) => (
                  <CommentItem key={comment.id} comment={comment} postId={postId} onReplySuccess={onCommentAdded} />
                ))}
              </ol>
            )}
          </div>

          <Button
            type="button"
            variant="action"
            tone="primary"
            size="inline"
            onClick={onClose}
            className="mt-3 w-full rounded-none border-t border-boulio-primary/8 py-2.5 text-note"
          >
            <ChevronUp size={13} />
            Replier
          </Button>
        </section>
      </div>
    </div>
  )
}
