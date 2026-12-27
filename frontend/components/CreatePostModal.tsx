import { useId, useState, type KeyboardEvent, type SubmitEvent } from 'react'
import { useCreatePostMutation, useDeletePostMutation, useUploadMediaMutation } from '@/api/posts'
import { AttachmentList } from '@/components/AttachmentList'
import { AttachmentToolbar } from '@/components/AttachmentToolbar'
import { VideoField } from '@/components/VideoField'
import { Button } from '@/components/ui/button'
import { FieldMessage } from '@/components/ui/field-message'
import { Modal, ModalCancel } from '@/components/ui/modal'
import { Textarea } from '@/components/ui/textarea'
import { useAttachments } from '@/hooks/useAttachments'
import { useVideoUrl } from '@/hooks/useVideoUrl'
import { useAuthStore } from '@/stores/auth-store'
import type { Post } from '@/types/post'

interface CreatePostModalProps {
  open: boolean
  onClose: () => void
}

const MAX_CHARS = 2000
/** Le compteur ne paraît qu'à l'approche de la limite. */
const COUNTER_FROM = 200

export function CreatePostModal({ open, onClose }: CreatePostModalProps) {
  const [content, setContent] = useState('')
  const video = useVideoUrl()
  const files = useAttachments()
  const contentId = useId()
  const userId = useAuthStore((s) => s.user?.id)

  const createMutation = useCreatePostMutation(userId)
  const uploadMutation = useUploadMediaMutation()
  const deleteMutation = useDeletePostMutation(userId)

  if (!open) return null

  const remaining = MAX_CHARS - content.length
  const isSubmitting = createMutation.isPending || uploadMutation.isPending
  const canSubmit = content.trim() !== '' && remaining >= 0 && !video.error && !isSubmitting

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault()
    if (!canSubmit) return

    let post: Post
    try {
      post = await createMutation.mutateAsync({ content: content.trim(), videoUrl: video.value })
    } catch {
      return // Le message s'affiche sous le formulaire, la saisie reste en place
    }

    if (files.attachments.length > 0) {
      try {
        await uploadMutation.mutateAsync({ postId: post.id, files: files.attachments.map((a) => a.file) })
      } catch {
        // Le post vient d'être créé : sans le retirer, il resterait en ligne sans ses fichiers, et
        // « Publier » à nouveau le doublerait
        deleteMutation.mutate(post.id)
        return
      }
    }

    setContent('')
    video.clear()
    files.clear()
    onClose()
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) e.currentTarget.form?.requestSubmit()
  }

  return (
    <Modal title="Nouveau post" onClose={onClose} size="lg" className="max-h-(--h-overlay) overflow-y-auto">
      <form onSubmit={handleSubmit}>
        <label htmlFor={contentId} className="sr-only">
          Contenu du post
        </label>
        <Textarea
          id={contentId}
          autoFocus
          rows={4}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Partagez quelque chose avec la communauté…"
        />

        <AttachmentList attachments={files.attachments} onRemoveAttachment={files.remove} />
        {video.isOpen && <VideoField video={video} />}

        <div role="alert" className="mt-2">
          {files.error && <FieldMessage size="md">{files.error}</FieldMessage>}
          {(createMutation.isError || uploadMutation.isError) && (
            <FieldMessage size="md">Une erreur est survenue. Réessaie.</FieldMessage>
          )}
        </div>

        <footer className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AttachmentToolbar
              imageCount={files.imageCount}
              documentCount={files.documentCount}
              hasVideo={video.isOpen}
              onAddImages={files.addImages}
              onAddDocument={files.addDocument}
              onAddVideo={video.open}
            />
            <div aria-live="polite">
              {remaining < COUNTER_FROM && (
                <FieldMessage tone={remaining < 0 ? 'danger' : 'muted'}>
                  {remaining}
                  <span className="sr-only"> caractères restants</span>
                </FieldMessage>
              )}
            </div>
          </div>

          <div className="flex gap-2">
            <ModalCancel onCancel={onClose} />
            <Button type="submit" variant="accent" size="sm" disabled={!canSubmit}>
              {isSubmitting ? 'Publication…' : 'Publier'}
            </Button>
          </div>
        </footer>
      </form>
    </Modal>
  )
}
