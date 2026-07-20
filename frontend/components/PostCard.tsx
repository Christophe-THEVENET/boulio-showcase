import { useState, useRef, useEffect, useCallback, memo } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from '@tanstack/react-router'
import { Heart, MessageCircle, Repeat2, ArrowRight, User, MoreHorizontal, Trash2, Pencil, X, ImagePlus, FileUp, ChevronUp, Video } from 'lucide-react'
import { ReportButton } from '@/components/ReportButton'
import { MediaGrid } from '@/components/MediaGrid'
import { DocumentCard } from '@/components/DocumentCard'
import imageCompression from 'browser-image-compression'
import {
  useLikeMutation,
  useUnlikeMutation,
  useRepostMutation,
  useUnrepostMutation,
  useCreateCommentMutation,
  useCreateReplyMutation,
  useCommentsQuery,
  useDeletePostMutation,
  useUpdatePostMutation,
  useUploadMediaMutation,
  useDeleteMediaMutation,
} from '@/api/posts'
import { useFollowMutation, useUnfollowMutation } from '@/api/users'
import { useAuthStore } from '@/stores/auth-store'
import { VideoEmbed } from '@/components/VideoEmbed'
import { isValidVideoUrl } from '@/lib/video'
import type { Comment, Post, PostMedia } from '@/types/post'

const ACCEPTED_IMAGES = ['image/jpeg', 'image/png', 'image/webp']
const ACCEPTED_DOCS = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]
const MAX_DOCS = 3
const MAX_DOC_SIZE = 10 * 1024 * 1024

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 60) return `il y a ${minutes}min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `il y a ${hours}h`
  const days = Math.floor(hours / 24)
  return `il y a ${days}j`
}


interface CommentItemProps {
  comment: Comment
  depth?: number
  postId: number
  onReplySuccess: () => void
}

function CommentItem({ comment, depth = 0, postId, onReplySuccess }: CommentItemProps) {
  const [showReplyForm, setShowReplyForm] = useState(false)
  const [showReplies, setShowReplies] = useState(false)
  const [replyContent, setReplyContent] = useState('')
  const replyMutation = useCreateReplyMutation(postId)
  const currentUser = useAuthStore((s) => s.user)
  const isCommentAuthor = currentUser?.id === comment.user.id

  function handleReply(e: React.FormEvent) {
    e.preventDefault()
    if (!replyContent.trim()) return
    replyMutation.mutate(
      { content: replyContent.trim(), parentId: comment.id },
      {
        onSuccess: () => {
          setReplyContent('')
          setShowReplyForm(false)
          onReplySuccess()
        },
      },
    )
  }

  const repliesId = `comment-${comment.id}-replies`

  return (
    <li className="flex gap-2 mt-1">
      <Link
        to="/membres/$pseudo"
        params={{ pseudo: comment.user.pseudo }}
        aria-label={`Profil de ${comment.user.displayName}`}
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-boulio-surface text-boulio-muted"
      >
        {comment.user.avatar ? (
          <img
            src={comment.user.avatar}
            alt=""
            width={24}
            height={24}
            loading="lazy"
            decoding="async"
            className="h-6 w-6 rounded-full object-cover"
          />
        ) : (
          <User size={10} aria-hidden="true" />
        )}
      </Link>
      <div className="flex-1">
        <article className="rounded-lg bg-boulio-card px-3 py-2">
          <p className="text-xs font-lato leading-relaxed text-boulio-text/90">
            <Link to="/membres/$pseudo" params={{ pseudo: comment.user.pseudo }} rel="author" className="font-semibold mr-1 text-boulio-primary/70 hover:underline">
              {comment.user.displayName}
            </Link>
            {comment.content}
          </p>
          <footer className="mt-1.5 flex items-center gap-3">
            <time dateTime={comment.createdAt} className="text-[10px] font-lato text-boulio-muted">
              {timeAgo(comment.createdAt)}
            </time>
            {depth === 0 && currentUser && (
              <button
                type="button"
                onClick={() => setShowReplyForm((v) => !v)}
                aria-expanded={showReplyForm}
                className="cursor-pointer text-[10px] font-lato font-bold text-boulio-muted transition-colors hover:text-boulio-primary"
              >
                {showReplyForm ? 'Annuler' : 'Répondre'}
              </button>
            )}
            {comment.replies.length > 0 && (
              <button
                type="button"
                onClick={() => setShowReplies((v) => !v)}
                aria-expanded={showReplies}
                aria-controls={repliesId}
                className="cursor-pointer text-[10px] font-lato font-bold text-boulio-primary/70 transition-colors hover:text-boulio-primary"
              >
                {showReplies ? 'Masquer les réponses' : `${comment.replies.length} réponse${comment.replies.length > 1 ? 's' : ''}`}
              </button>
            )}
            {currentUser && !isCommentAuthor && (
              <ReportButton targetType="comment" targetId={comment.id} />
            )}
          </footer>
        </article>

        {/* Formulaire de réponse inline */}
        {depth === 0 && showReplyForm && (
          <form onSubmit={handleReply} className="mt-2">
            <div className="flex items-center gap-2 rounded-lg bg-boulio-surface px-3 py-2">
              <input
                autoFocus
                type="text"
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                placeholder={`Répondre à ${comment.user.displayName}…`}
                aria-label={`Répondre à ${comment.user.displayName}`}
                className="flex-1 bg-transparent text-xs font-lato text-boulio-text placeholder:text-boulio-muted/60 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!replyContent.trim() || replyMutation.isPending}
                aria-label="Envoyer la réponse"
                className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md bg-boulio-primary/10 text-boulio-primary transition-colors hover:bg-boulio-primary/20 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            </div>
          </form>
        )}

        {comment.replies.length > 0 && showReplies && (
          <ul id={repliesId} className="mt-2 space-y-1 border-l-2 border-boulio-primary/30 pl-3 ml-1">
            {comment.replies.map((reply) => (
              <CommentItem key={reply.id} comment={reply} depth={1} postId={postId} onReplySuccess={onReplySuccess} />
            ))}
          </ul>
        )}
      </div>
    </li>
  )
}

/**
 * Données structurées schema.org du post.
 * Permet aux moteurs d'indexer auteur, date et compteurs d'interactions
 * plutôt que de deviner à partir du rendu visuel.
 */
function buildPostJsonLd(post: Post): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const postUrl = `${origin}/posts/${post.id}`

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SocialMediaPosting',
    '@id': postUrl,
    url: postUrl,
    // headline limité à 110 caractères (recommandation Google)
    headline: post.content.slice(0, 110),
    articleBody: post.content,
    datePublished: post.createdAt,
    inLanguage: 'fr-FR',
    author: {
      '@type': 'Person',
      name: post.user.displayName,
      alternateName: post.user.pseudo,
      url: `${origin}/membres/${post.user.pseudo}`,
      ...(post.user.avatar ? { image: post.user.avatar } : {}),
    },
    ...(post.medias.some((m) => m.type === 'image')
      ? { image: post.medias.filter((m) => m.type === 'image').map((m) => m.url) }
      : {}),
    ...(post.videoUrl ? { video: { '@type': 'VideoObject', url: post.videoUrl } } : {}),
    commentCount: post.commentsCount,
    interactionStatistic: [
      { '@type': 'InteractionCounter', interactionType: 'https://schema.org/LikeAction', userInteractionCount: post.likesCount },
      { '@type': 'InteractionCounter', interactionType: 'https://schema.org/CommentAction', userInteractionCount: post.commentsCount },
      { '@type': 'InteractionCounter', interactionType: 'https://schema.org/ShareAction', userInteractionCount: post.repostsCount },
    ],
  }

  // Échappe `<` pour empêcher toute sortie prématurée de la balise script
  return JSON.stringify(jsonLd).replace(/</g, '\\u003c')
}

interface PostCardProps {
  post: Post
}

export const PostCard = memo(function PostCard({ post }: PostCardProps) {
  const [comment, setComment] = useState('')
  const [showComments, setShowComments] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [editContent, setEditContent] = useState(post.content)
  const menuBtnRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 })
  const [isFollowed, setIsFollowed] = useState(post.user.isFollowedByMe ?? false)
  const isBlocked = post.user.isBlockedByMe ?? false

  useEffect(() => {
    setIsFollowed(post.user.isFollowedByMe ?? false)
  }, [post.user.isFollowedByMe])
  const navigate = useNavigate()

  const currentUser = useAuthStore((s) => s.user)
  const isAuthor = currentUser?.id === post.user.id
  const commentsPanelId = `post-${post.id}-comments`

  const followMutation = useFollowMutation(post.user.id, post.user.pseudo, currentUser?.id)
  const unfollowMutation = useUnfollowMutation(post.user.id, post.user.pseudo, currentUser?.id)

  function handleFollow() {
    if (!currentUser) {
      navigate({ to: '/auth/login' })
      return
    }
    if (isFollowed) {
      setIsFollowed(false)
      unfollowMutation.mutate(undefined, { onError: () => setIsFollowed(true) })
    } else {
      setIsFollowed(true)
      followMutation.mutate(undefined, { onError: () => setIsFollowed(false) })
    }
  }

  const openMenu = useCallback(() => {
    if (!menuBtnRef.current) return
    const rect = menuBtnRef.current.getBoundingClientRect()
    const popupWidth = 176
    const margin = 8
    // fixed positioning: use viewport-relative coords (no scrollX/scrollY)
    let left = rect.right - popupWidth
    if (left < margin) left = margin
    if (left + popupWidth > window.innerWidth - margin) left = window.innerWidth - popupWidth - margin
    let top = rect.bottom + 4
    // Si le menu déborde en bas du viewport, l'afficher au-dessus
    const popupHeight = 100
    if (top + popupHeight > window.innerHeight - margin) {
      top = rect.top - popupHeight - 4
      if (top < margin) top = margin
    }
    setMenuPos({ top, left })
    setShowMenu(true)
  }, [])

  useEffect(() => {
    if (!showMenu) return
    function handleClickOutside(e: MouseEvent) {
      if (
        menuRef.current && !menuRef.current.contains(e.target as Node) &&
        menuBtnRef.current && !menuBtnRef.current.contains(e.target as Node)
      ) {
        setShowMenu(false)
        setConfirmDelete(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showMenu])

  // Optimistic local state
  const [localLiked, setLocalLiked] = useState(post.isLiked)
  const [localLikes, setLocalLikes] = useState(post.likesCount)
  const [localReposted, setLocalReposted] = useState(post.isReposted)
  const [localReposts, setLocalReposts] = useState(post.repostsCount)
  const [localCommentsCount, setLocalCommentsCount] = useState(post.commentsCount)

  // Médias en mode édition
  const editImageRef = useRef<HTMLInputElement>(null)
  const editDocRef = useRef<HTMLInputElement>(null)
  const [pendingFiles, setPendingFiles] = useState<{ file: File; preview: string | null; type: 'image' | 'document' }[]>([])
  const [removedMediaIds, setRemovedMediaIds] = useState<number[]>([])
  const [mediaError, setMediaError] = useState<string | null>(null)
  const [editVideoUrl, setEditVideoUrl] = useState(post.videoUrl ?? '')
  const [showEditVideoInput, setShowEditVideoInput] = useState(!!post.videoUrl)

  const deleteMutation = useDeletePostMutation(post.user.id)
  const updateMutation = useUpdatePostMutation()
  const uploadMutation = useUploadMediaMutation()
  const deleteMediaMutation = useDeleteMediaMutation()
  const likeMutation = useLikeMutation()
  const unlikeMutation = useUnlikeMutation()
  const repostMutation = useRepostMutation()
  const unrepostMutation = useUnrepostMutation()
  const commentMutation = useCreateCommentMutation(post.id)

  const existingImages = post.medias.filter((m) => m.type === 'image' && !removedMediaIds.includes(m.id))
  const existingDocs = post.medias.filter((m) => m.type === 'document' && !removedMediaIds.includes(m.id))
  const pendingImages = pendingFiles.filter((p) => p.type === 'image')
  const pendingDocs = pendingFiles.filter((p) => p.type === 'document')
  const totalImages = existingImages.length + pendingImages.length
  const totalDocs = existingDocs.length + pendingDocs.length

  async function handleEditAddImages(files: FileList) {
    setMediaError(null)
    const remaining = 5 - totalImages
    if (remaining <= 0) { setMediaError('Maximum 5 images par post.'); return }
    const toAdd = Array.from(files).slice(0, remaining)
    const newPending: typeof pendingFiles = []
    for (const file of toAdd) {
      if (!ACCEPTED_IMAGES.includes(file.type)) { setMediaError('Format non accepté. JPG, PNG ou WebP uniquement.'); continue }
      let compressed = file
      try { compressed = await imageCompression(file, { maxSizeMB: 1, maxWidthOrHeight: 1920, useWebWorker: true }) } catch { /* keep original */ }
      newPending.push({ file: compressed, preview: URL.createObjectURL(compressed), type: 'image' })
    }
    setPendingFiles((prev) => [...prev, ...newPending])
  }

  function handleEditAddDoc(file: File) {
    setMediaError(null)
    if (totalDocs >= MAX_DOCS) { setMediaError(`Maximum ${MAX_DOCS} documents par post.`); return }
    if (!ACCEPTED_DOCS.includes(file.type)) { setMediaError('Format non accepté. PDF, Word ou Excel uniquement.'); return }
    if (file.size > MAX_DOC_SIZE) { setMediaError('Document trop volumineux. Maximum 10 Mo.'); return }
    setPendingFiles((prev) => [...prev, { file, preview: null, type: 'document' }])
  }

  function removeExistingMedia(media: PostMedia) {
    setRemovedMediaIds((prev) => [...prev, media.id])
  }

  function removePendingFile(index: number) {
    setPendingFiles((prev) => {
      const updated = [...prev]
      const item = updated[index]
      if (item.preview) URL.revokeObjectURL(item.preview)
      updated.splice(index, 1)
      return updated
    })
  }

  function cancelEdit() {
    setEditMode(false)
    setEditContent(post.content)
    setEditVideoUrl(post.videoUrl ?? '')
    setShowEditVideoInput(!!post.videoUrl)
    pendingFiles.forEach((p) => { if (p.preview) URL.revokeObjectURL(p.preview) })
    setPendingFiles([])
    setRemovedMediaIds([])
    setMediaError(null)
  }

  const editVideoError = editVideoUrl && !isValidVideoUrl(editVideoUrl)
    ? 'URL non reconnue. YouTube ou Dailymotion uniquement.'
    : null

  async function handleSave() {
    if (!editContent.trim() || updateMutation.isPending || editVideoError) return
    const trimmedVideo = editVideoUrl.trim()
    await updateMutation.mutateAsync({
      postId: post.id,
      content: editContent.trim(),
      videoUrl: trimmedVideo && isValidVideoUrl(trimmedVideo) ? trimmedVideo : null,
    })
    // Supprimer les médias retirés
    for (const mediaId of removedMediaIds) {
      await deleteMediaMutation.mutateAsync({ postId: post.id, mediaId })
    }
    // Uploader les nouveaux fichiers
    if (pendingFiles.length > 0) {
      await uploadMutation.mutateAsync({ postId: post.id, files: pendingFiles.map((p) => p.file) })
    }
    pendingFiles.forEach((p) => { if (p.preview) URL.revokeObjectURL(p.preview) })
    setPendingFiles([])
    setRemovedMediaIds([])
    setMediaError(null)
    setEditMode(false)
  }

  const isSaving = updateMutation.isPending || deleteMediaMutation.isPending || uploadMutation.isPending

  const { data: comments, isLoading: commentsLoading } = useCommentsQuery(post.id)

  function handleLike() {
    if (!currentUser) {
      navigate({ to: '/auth/login' })
      return
    }
    if (localLiked) {
      setLocalLiked(false)
      setLocalLikes((n) => n - 1)
      unlikeMutation.mutate(post.id, {
        onError: () => {
          setLocalLiked(true)
          setLocalLikes((n) => n + 1)
        },
      })
    } else {
      setLocalLiked(true)
      setLocalLikes((n) => n + 1)
      likeMutation.mutate(post.id, {
        onError: () => {
          setLocalLiked(false)
          setLocalLikes((n) => n - 1)
        },
      })
    }
  }

  function handleRepost() {
    if (!currentUser) {
      navigate({ to: '/auth/login' })
      return
    }
    if (localReposted) {
      setLocalReposted(false)
      setLocalReposts((n) => n - 1)
      unrepostMutation.mutate(post.id, {
        onError: () => {
          setLocalReposted(true)
          setLocalReposts((n) => n + 1)
        },
      })
    } else {
      setLocalReposted(true)
      setLocalReposts((n) => n + 1)
      repostMutation.mutate(post.id, {
        onError: () => {
          setLocalReposted(false)
          setLocalReposts((n) => n - 1)
        },
      })
    }
  }

  function handleComment(e: React.FormEvent) {
    e.preventDefault()
    if (!comment.trim()) return

    commentMutation.mutate(comment.trim(), {
      onSuccess: () => {
        setComment('')
        setLocalCommentsCount((n) => n + 1)
      },
    })
  }

  function handleToggleComments() {
    setShowComments((v) => !v)
  }

  return (
    <article className="rounded-xl bg-boulio-card" aria-labelledby={`post-${post.id}-author`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: buildPostJsonLd(post) }}
      />
      {/* Badge repost */}
      {post.repostedBy && (
        <div className="flex items-center gap-1.5 px-4 pt-3 pb-0 text-[11px] font-lato text-boulio-muted">
          <Repeat2 className="size-3.5 text-boulio-accent" aria-hidden="true" />
          <Link
            to="/membres/$pseudo"
            params={{ pseudo: post.repostedBy.pseudo }}
            className="hover:underline hover:text-boulio-accent transition-colors"
          >
            {post.repostedBy.displayName}
          </Link>
          <span>a reposté</span>
        </div>
      )}
      {/* Contenu principal */}
      <div className="p-4">
      {/* Header */}
      <header className="flex items-center gap-3">
        <Link
          to="/membres/$pseudo"
          params={{ pseudo: post.user.pseudo }}
          aria-label={`Profil de ${post.user.displayName}`}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-boulio-surface text-boulio-muted"
        >
          {post.user.avatar ? (
            <img
              src={post.user.avatar}
              alt=""
              width={36}
              height={36}
              loading="lazy"
              decoding="async"
              className="h-9 w-9 rounded-full object-cover"
            />
          ) : (
            <User size={16} aria-hidden="true" />
          )}
        </Link>
        <div className="flex-1">
          <Link
            to="/membres/$pseudo"
            params={{ pseudo: post.user.pseudo }}
            id={`post-${post.id}-author`}
            rel="author"
            className="text-sm font-bold font-lato text-boulio-text hover:underline"
          >
            {post.user.displayName}
          </Link>
          <p className="text-[11px] font-lato text-boulio-muted">
            <time dateTime={post.createdAt}>{timeAgo(post.createdAt)}</time>
            {post.isEdited && (
              <span className="ml-1 opacity-60">(modifié)</span>
            )}
          </p>
        </div>

        {currentUser && !isAuthor && !isBlocked && (
          <div className="group relative z-10">
            <button
              onClick={handleFollow}
              disabled={followMutation.isPending || unfollowMutation.isPending}
              className={`flex h-7 shrink-0 cursor-pointer items-center rounded-full px-3 text-[11px] font-lato font-semibold transition-colors disabled:opacity-50 ${
                isFollowed
                  ? 'bg-boulio-primary/15 text-boulio-primary hover:bg-boulio-primary/25'
                  : 'bg-boulio-accent/15 text-boulio-accent hover:bg-boulio-accent/25'
              }`}
            >
              {isFollowed ? 'Suivi' : 'Suivre'}
            </button>
            {/* Infobulle purement visuelle : masquée aux lecteurs d'écran et aux crawlers */}
            <div aria-hidden="true" className="pointer-events-none absolute bottom-full right-0 mb-2 whitespace-nowrap rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-lato text-gray-900 shadow-lg opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-hover:delay-[1000ms]">
              {isFollowed ? 'Ne plus suivre cet utilisateur' : 'Suivre pour voir ses prochains posts'}
              <div className="absolute right-3 top-full border-4 border-transparent border-t-white" />
            </div>
          </div>
        )}

        {isAuthor && (
          <div className="relative">
            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => { if (showMenu) { setShowMenu(false); setConfirmDelete(false) } else { openMenu() } }}
              aria-label="Actions sur le post"
              aria-haspopup="menu"
              aria-expanded={showMenu}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-boulio-muted transition-colors hover:bg-boulio-surface hover:text-boulio-text"
            >
              <MoreHorizontal size={16} aria-hidden="true" />
            </button>

            {showMenu && createPortal(
              <div ref={menuRef} className="fixed z-[9999] w-44 overflow-hidden rounded-xl border border-boulio-primary/10 bg-boulio-card shadow-lg" style={{ top: menuPos.top, left: menuPos.left }}>
                {!confirmDelete ? (
                  <div role="menu" aria-label="Actions sur le post">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => { setEditMode(true); setShowMenu(false) }}
                      className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-sm font-lato text-boulio-text transition-colors hover:bg-boulio-hover"
                    >
                      <Pencil size={14} className="text-boulio-muted" aria-hidden="true" />
                      Modifier
                    </button>
                    <div role="separator" className="mx-3 border-t border-boulio-primary/8" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => setConfirmDelete(true)}
                      className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-sm font-lato text-boulio-danger transition-colors hover:bg-boulio-danger/6"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      Supprimer
                    </button>
                  </div>
                ) : (
                  <div className="p-3" role="group" aria-label="Confirmation de suppression">
                    <p className="mb-2 text-xs font-lato text-boulio-text">
                      Supprimer ce post ?
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="flex-1 cursor-pointer rounded-lg bg-boulio-surface px-3 py-1.5 text-xs font-lato text-boulio-muted transition-colors hover:text-boulio-text"
                      >
                        Annuler
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteMutation.mutate(post.id)}
                        disabled={deleteMutation.isPending}
                        className="flex-1 cursor-pointer rounded-lg bg-boulio-danger/10 px-3 py-1.5 text-xs font-bold font-lato text-boulio-danger transition-colors hover:bg-boulio-danger/20 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {deleteMutation.isPending ? '...' : 'Confirmer'}
                      </button>
                    </div>
                  </div>
                )}
              </div>,
              document.body
            )}
          </div>
        )}
      </header>

      {/* Content */}
      {editMode ? (
        <div className="mt-3">
          <textarea
            autoFocus
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            rows={3}
            maxLength={2000}
            aria-label="Modifier le contenu du post"
            className="w-full resize-y rounded-xl bg-boulio-base px-3 py-2 text-sm font-lato text-boulio-text/90 placeholder:text-boulio-muted/60 focus:outline-none focus:ring-1 focus:ring-boulio-primary/40 min-h-[80px] max-h-[400px]"
          />

          {/* Médias existants */}
          {(existingImages.length > 0 || pendingImages.length > 0) && (
            <ul className="mt-2 flex flex-wrap gap-2" aria-label="Images du post">
              {existingImages.map((m) => (
                <li key={m.id} className="relative h-16 w-16 overflow-hidden rounded-lg">
                  <img src={m.url} alt="" width={64} height={64} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => removeExistingMedia(m)} aria-label={`Retirer l'image ${m.originalName}`} className="absolute right-0.5 top-0.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80">
                    <X size={10} aria-hidden="true" />
                  </button>
                </li>
              ))}
              {pendingImages.map((p, i) => (
                <li key={`new-${i}`} className="relative h-16 w-16 overflow-hidden rounded-lg border border-boulio-primary/30">
                  <img src={p.preview!} alt="" width={64} height={64} decoding="async" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => removePendingFile(pendingFiles.indexOf(p))} aria-label={`Retirer l'image ${p.file.name}`} className="absolute right-0.5 top-0.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80">
                    <X size={10} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {(existingDocs.length > 0 || pendingDocs.length > 0) && (
            <ul aria-label="Documents du post">
              {existingDocs.map((doc) => (
                <li key={doc.id} className="mt-2 flex items-center justify-between rounded-lg bg-boulio-surface px-3 py-2 text-xs font-lato text-boulio-text">
                  <span className="truncate">{doc.originalName}</span>
                  <button type="button" onClick={() => removeExistingMedia(doc)} aria-label={`Retirer le document ${doc.originalName}`} className="ml-2 shrink-0 cursor-pointer text-boulio-muted hover:text-boulio-danger"><X size={12} aria-hidden="true" /></button>
                </li>
              ))}
              {pendingDocs.map((p, i) => (
                <li key={`newdoc-${i}`} className="mt-2 flex items-center justify-between rounded-lg border border-boulio-primary/30 bg-boulio-surface px-3 py-2 text-xs font-lato text-boulio-text">
                  <span className="truncate">{p.file.name}</span>
                  <button type="button" onClick={() => removePendingFile(pendingFiles.indexOf(p))} aria-label={`Retirer le document ${p.file.name}`} className="ml-2 shrink-0 cursor-pointer text-boulio-muted hover:text-boulio-danger"><X size={12} aria-hidden="true" /></button>
                </li>
              ))}
            </ul>
          )}

          {/* Champ vidéo en mode édition */}
          {showEditVideoInput && (
            <div className="mt-2 space-y-1">
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  value={editVideoUrl}
                  onChange={(e) => setEditVideoUrl(e.target.value)}
                  placeholder="YouTube ou Dailymotion"
                  aria-label="URL de la vidéo (YouTube ou Dailymotion)"
                  aria-invalid={!!editVideoError}
                  aria-describedby={editVideoError ? `post-${post.id}-video-error` : undefined}
                  className="flex-1 rounded-lg bg-boulio-base px-3 py-1.5 text-xs font-lato text-boulio-text placeholder:text-boulio-muted/50 focus:outline-none focus:ring-1 focus:ring-boulio-primary/40"
                />
                <button
                  type="button"
                  onClick={() => { setEditVideoUrl(''); setShowEditVideoInput(false) }}
                  aria-label="Retirer la vidéo"
                  className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-boulio-muted transition-colors hover:text-boulio-danger"
                >
                  <X size={12} aria-hidden="true" />
                </button>
              </div>
              {editVideoError && (
                <p id={`post-${post.id}-video-error`} role="alert" className="text-[10px] font-lato text-boulio-danger">{editVideoError}</p>
              )}
              {editVideoUrl && !editVideoError && <VideoEmbed url={editVideoUrl} />}
            </div>
          )}

          {mediaError && <p role="alert" className="mt-1 text-[11px] font-lato text-boulio-danger">{mediaError}</p>}

          <div className="mt-2 flex items-center justify-between">
            {/* Boutons ajout médias */}
            <div className="flex items-center gap-1">
              <input ref={editImageRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => e.target.files && handleEditAddImages(e.target.files)} />
              <div className="group relative z-10">
                <button type="button" disabled={totalImages >= 5} onClick={() => editImageRef.current?.click()} aria-label={`Ajouter des photos (${totalImages} sur 5)`} className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-boulio-muted transition-colors hover:bg-boulio-surface hover:text-boulio-primary disabled:cursor-not-allowed disabled:opacity-30">
                  <ImagePlus size={14} aria-hidden="true" />
                </button>
                <div aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-lato text-gray-900 shadow-lg opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-hover:delay-[1000ms]">
                  Photos ({totalImages}/5)
                  <div className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-white" />
                </div>
              </div>
              <input ref={editDocRef} type="file" accept=".pdf,.doc,.docx,.xls,.xlsx" className="hidden" onChange={(e) => e.target.files?.[0] && handleEditAddDoc(e.target.files[0])} />
              <div className="group relative z-10">
                <button type="button" disabled={totalDocs >= MAX_DOCS} onClick={() => editDocRef.current?.click()} aria-label={`Ajouter un document (${totalDocs} sur ${MAX_DOCS})`} className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-boulio-muted transition-colors hover:bg-boulio-surface hover:text-boulio-primary disabled:cursor-not-allowed disabled:opacity-30">
                  <FileUp size={14} aria-hidden="true" />
                </button>
                <div aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-lato text-gray-900 shadow-lg opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-hover:delay-[1000ms]">
                  Documents ({totalDocs}/{MAX_DOCS})
                  <div className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-white" />
                </div>
              </div>
              <div className="group relative z-10">
                <button type="button" disabled={showEditVideoInput} onClick={() => setShowEditVideoInput(true)} aria-label="Ajouter une vidéo (1 maximum)" className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-boulio-muted transition-colors hover:bg-boulio-surface hover:text-boulio-primary disabled:cursor-not-allowed disabled:opacity-30">
                  <Video size={14} aria-hidden="true" />
                </button>
                <div aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-lato text-gray-900 shadow-lg opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-hover:delay-[1000ms]">
                  Vidéo (1 max)
                  <div className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-white" />
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button type="button" onClick={cancelEdit} className="cursor-pointer rounded-lg bg-boulio-surface px-3 py-1.5 text-xs font-lato text-boulio-muted transition-colors hover:text-boulio-text">
                Annuler
              </button>
              <button
                type="button"
                disabled={!editContent.trim() || isSaving}
                onClick={handleSave}
                className="cursor-pointer rounded-lg bg-boulio-primary/10 px-3 py-1.5 text-xs font-bold font-lato text-boulio-primary transition-colors hover:bg-boulio-primary/20 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isSaving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <p className="mt-3 whitespace-pre-wrap body-content">
          {post.content}
        </p>
      )}

      {/* Images (mode lecture) */}
      {!editMode && <MediaGrid images={post.medias.filter((m) => m.type === 'image')} />}

      {/* Documents (mode lecture) */}
      {!editMode && post.medias
        .filter((m) => m.type === 'document')
        .map((doc) => (
          <DocumentCard key={doc.id} document={doc} />
        ))}

      {/* Vidéo embed (mode lecture) */}
      {!editMode && post.videoUrl && <VideoEmbed url={post.videoUrl} />}

      {/* Actions */}
      <footer className="mt-4 flex items-center gap-5">
        {/* Like */}
        <div className="group relative z-10">
          <button
            type="button"
            onClick={handleLike}
            aria-pressed={localLiked}
            aria-label={`J'aime — ${localLikes}`}
            className="flex cursor-pointer items-center gap-1.5 text-sm font-lato text-boulio-muted transition-colors hover:text-boulio-danger"
          >
            <Heart size={16} fill={localLiked ? 'currentColor' : 'none'} className={localLiked ? 'text-boulio-danger' : ''} aria-hidden="true" />
            <span>{localLikes}</span>
          </button>
          <div aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-lato text-gray-900 shadow-lg opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-hover:delay-[1000ms]">
            {localLiked ? 'Retirer le like' : 'Liker'}
            <div className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-white" />
          </div>
        </div>

        {/* Commentaires */}
        <div className="group relative z-10">
          <button
            type="button"
            onClick={handleToggleComments}
            aria-expanded={showComments}
            aria-controls={commentsPanelId}
            aria-label={`Commentaires — ${localCommentsCount}`}
            className={`flex cursor-pointer items-center gap-1.5 text-sm font-lato transition-colors hover:text-boulio-primary ${showComments ? 'text-boulio-primary' : 'text-boulio-muted'}`}
          >
            <MessageCircle size={16} fill={showComments ? 'currentColor' : 'none'} aria-hidden="true" />
            <span>{localCommentsCount}</span>
          </button>
          <div aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-lato text-gray-900 shadow-lg opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-hover:delay-[1000ms]">
            {showComments ? 'Masquer les commentaires' : 'Commentaires'}
            <div className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-white" />
          </div>
        </div>

        {/* Repost */}
        <div className="group relative z-10">
          <button
            type="button"
            onClick={handleRepost}
            aria-pressed={localReposted}
            aria-label={`Repartager — ${localReposts}`}
            className="flex cursor-pointer items-center gap-1.5 text-sm font-lato text-boulio-muted transition-colors hover:text-boulio-success"
          >
            <Repeat2 size={16} className={localReposted ? 'text-boulio-success' : ''} aria-hidden="true" />
            <span>{localReposts}</span>
          </button>
          <div aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-lato text-gray-900 shadow-lg opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-hover:delay-[1000ms]">
            {localReposted ? 'Annuler le repartage' : 'Repartager'}
            <div className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-white" />
          </div>
        </div>

        {/* Signalement — visible pour les membres non-auteurs */}
        {currentUser && !isAuthor && (
          <div className="ml-auto">
            <ReportButton targetType="post" targetId={post.id} />
          </div>
        )}
      </footer>
      </div>{/* fin wrapper p-4 */}

      {/* Volet commentaires — se déplie avec transition */}
      <div className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${showComments ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        {/* `inert` retire le volet replié du parcours clavier et de l'arbre d'accessibilité */}
        <div className="overflow-hidden" inert={!showComments}>
        <section id={commentsPanelId} aria-label="Commentaires du post" className="border-t border-boulio-primary/10 px-4 pt-3 pb-1">
          {/* Formulaire */}
          {currentUser ? (
            <form onSubmit={handleComment} className="mb-3">
              <div className="flex items-center gap-2 rounded-lg bg-boulio-surface px-3 py-2">
                <input
                  ref={(el) => { if (el && showComments) el.focus(); }}
                  type="text"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Écrivez un commentaire…"
                  aria-label="Écrivez un commentaire"
                  className="flex-1 bg-transparent text-xs font-lato text-boulio-text placeholder:text-boulio-muted/60 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!comment.trim() || commentMutation.isPending}
                  aria-label="Publier le commentaire"
                  className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md bg-boulio-primary/10 text-boulio-primary transition-colors hover:bg-boulio-primary/20 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ArrowRight size={13} aria-hidden="true" />
                </button>
              </div>
            </form>
          ) : (
            <div className="mb-3 rounded-lg bg-boulio-surface px-4 py-3 text-center">
              <p className="text-xs font-lato text-boulio-muted">
                <Link to="/auth/login" className="font-semibold text-boulio-primary hover:underline">Connectez-vous</Link>{' '}
                pour laisser un commentaire.
              </p>
            </div>
          )}

          {/* Liste des commentaires */}
          <div className="rounded-lg bg-boulio-surface/40 p-2 max-h-[480px] overflow-y-auto">
            {commentsLoading ? (
              <div className="space-y-3" role="status" aria-label="Chargement des commentaires">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div key={i} aria-hidden="true" className="flex animate-pulse gap-2.5">
                    <div className="h-7 w-7 shrink-0 rounded-full bg-boulio-surface" />
                    <div className="flex-1 space-y-1.5 rounded-lg bg-boulio-surface p-2.5">
                      <div className="h-2.5 w-20 rounded bg-boulio-base" />
                      <div className="h-2 w-3/4 rounded bg-boulio-base" />
                    </div>
                  </div>
                ))}
              </div>
            ) : comments && comments.length > 0 ? (
              <ol className="space-y-3">
                {comments.map((c) => (
                  <CommentItem
                    key={c.id}
                    comment={c}
                    postId={post.id}
                    onReplySuccess={() => setLocalCommentsCount((n) => n + 1)}
                  />
                ))}
              </ol>
            ) : (
              <p className="py-4 text-center text-xs font-lato text-boulio-muted">
                Aucun commentaire pour l'instant.
              </p>
            )}
          </div>

          {/* Bouton replier en bas */}
          <button
            type="button"
            onClick={handleToggleComments}
            aria-expanded={showComments}
            aria-controls={commentsPanelId}
            className="mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 border-t border-boulio-primary/8 py-2.5 text-[11px] font-lato text-boulio-muted transition-colors hover:text-boulio-primary"
          >
            <ChevronUp size={13} aria-hidden="true" />
            Replier
          </button>
        </section>
        </div>
      </div>
    </article>
  )
})
