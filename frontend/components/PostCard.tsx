import { memo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Repeat2 } from 'lucide-react'
import { DocumentCard } from '@/components/DocumentCard'
import { FollowButton } from '@/components/FollowButton'
import { MediaGrid } from '@/components/MediaGrid'
import { PostActions } from '@/components/PostActions'
import { PostComments } from '@/components/PostComments'
import { PostEditForm } from '@/components/PostEditForm'
import { PostMenu } from '@/components/PostMenu'
import { VideoEmbed } from '@/components/VideoEmbed'
import { UserAvatar } from '@/components/ui/user-avatar'
import { formatPostDate } from '@/lib/post-date'
import { buildPostJsonLd } from '@/lib/post-json-ld'
import { useAuthStore } from '@/stores/auth-store'
import type { Post } from '@/types/post'

interface PostCardProps {
  post: Post
  /** Visible dès l'arrivée sur la page : ses photos et sa vidéo se chargent avant les autres. */
  isFirstScreen?: boolean
}

/** Une publication du fil. `<article>` : un contenu autonome, qui garde son sens hors du fil. */
export const PostCard = memo(function PostCard({ post, isFirstScreen = false }: PostCardProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [showComments, setShowComments] = useState(false)
  const [commentsCount, setCommentsCount] = useState(post.commentsCount)
  const currentUser = useAuthStore((s) => s.user)

  const { user, repostedBy } = post
  const isAuthor = currentUser?.id === user.id
  const canFollow = currentUser !== null && !isAuthor && !user.isBlockedByMe
  const authorId = `post-${post.id}-author`
  const commentsId = `post-${post.id}-comments`

  return (
    <article className="rounded-xl bg-boulio-card" aria-labelledby={authorId}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: buildPostJsonLd(post) }} />

      {repostedBy && (
        <p className="flex items-center gap-1.5 px-4 pt-3 text-note font-lato text-boulio-muted">
          <Repeat2 className="size-3.5 text-boulio-accent" />
          <Link
            to="/membres/$pseudo"
            params={{ pseudo: repostedBy.pseudo }}
            className="transition-colors hover:text-boulio-accent hover:underline"
          >
            {repostedBy.displayName}
          </Link>
          <span>a reposté</span>
        </p>
      )}

      <div className="p-4">
        <header className="flex items-center gap-3">
          <Link
            to="/membres/$pseudo"
            params={{ pseudo: user.pseudo }}
            aria-label={`Profil de ${user.displayName}`}
            className="shrink-0"
          >
            <UserAvatar user={user} />
          </Link>
          <div className="flex-1">
            <Link
              to="/membres/$pseudo"
              params={{ pseudo: user.pseudo }}
              id={authorId}
              rel="author"
              className="text-sm font-bold font-lato text-boulio-text hover:underline"
            >
              {user.displayName}
            </Link>
            <p className="text-note font-lato text-boulio-muted">
              <time dateTime={post.createdAt}>{formatPostDate(post.createdAt)}</time>
              {post.isEdited && ' (modifié)'}
            </p>
          </div>

          {canFollow && <FollowButton user={user} viewerId={currentUser.id} />}
          {isAuthor && <PostMenu postId={post.id} authorId={user.id} onEdit={() => setIsEditing(true)} />}
        </header>

        {isEditing ? (
          <PostEditForm post={post} onClose={() => setIsEditing(false)} />
        ) : (
          <>
            <p className="mt-3 whitespace-pre-wrap body-content">{post.content}</p>
            <MediaGrid images={post.medias.filter((m) => m.type === 'image')} isFirstScreen={isFirstScreen} />
            {post.medias
              .filter((m) => m.type === 'document')
              .map((document) => (
                <DocumentCard key={document.id} document={document} />
              ))}
            {post.videoUrl && <VideoEmbed url={post.videoUrl} isFirstScreen={isFirstScreen} />}
          </>
        )}

        <PostActions
          post={post}
          commentsCount={commentsCount}
          commentsId={commentsId}
          areCommentsOpen={showComments}
          onToggleComments={() => setShowComments((v) => !v)}
        />
      </div>

      <PostComments
        id={commentsId}
        postId={post.id}
        isOpen={showComments}
        onClose={() => setShowComments(false)}
        onCommentAdded={() => setCommentsCount((n) => n + 1)}
      />
    </article>
  )
})
