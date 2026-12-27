import { useId, useState, type SubmitEvent } from 'react'
import { useDeleteMediaMutation, useUpdatePostMutation, useUploadMediaMutation } from '@/api/posts'
import { AttachmentList } from '@/components/AttachmentList'
import { AttachmentToolbar } from '@/components/AttachmentToolbar'
import { VideoField } from '@/components/VideoField'
import { Button } from '@/components/ui/button'
import { FieldMessage } from '@/components/ui/field-message'
import { Textarea } from '@/components/ui/textarea'
import { useAttachments } from '@/hooks/useAttachments'
import { useVideoUrl } from '@/hooks/useVideoUrl'
import type { Post } from '@/types/post'

interface PostEditFormProps {
  post: Post
  /** Modification enregistrée ou abandonnée. */
  onClose: () => void
}

const MAX_CHARS = 2000

/** Modification d'une publication, à la place de son contenu. */
export function PostEditForm({ post, onClose }: PostEditFormProps) {
  const [content, setContent] = useState(post.content)
  const [removedIds, setRemovedIds] = useState<number[]>([])
  const kept = post.medias.filter((media) => !removedIds.includes(media.id))
  const files = useAttachments({
    images: kept.filter((media) => media.type === 'image').length,
    documents: kept.filter((media) => media.type === 'document').length,
  })
  const video = useVideoUrl(post.videoUrl ?? '')
  const contentId = useId()

  const updateMutation = useUpdatePostMutation()
  const deleteMediaMutation = useDeleteMediaMutation()
  const uploadMutation = useUploadMediaMutation()
  const mutations = [updateMutation, deleteMediaMutation, uploadMutation]

  const isSaving = mutations.some((mutation) => mutation.isPending)
  const canSave = content.trim() !== '' && !video.error && !isSaving

  function close() {
    files.clear()
    onClose()
  }

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault()
    if (!canSave) return

    try {
      await updateMutation.mutateAsync({ postId: post.id, content: content.trim(), videoUrl: video.value })
      for (const media of post.medias.filter(({ id }) => removedIds.includes(id))) {
        await deleteMediaMutation.mutateAsync({ postId: post.id, mediaId: media.id })
      }
      if (files.attachments.length > 0) {
        await uploadMutation.mutateAsync({ postId: post.id, files: files.attachments.map((a) => a.file) })
      }
    } catch {
      return // Le message s'affiche sous le formulaire, la saisie reste en place
    }
    close()
  }

  return (
    <form onSubmit={handleSubmit} className="mt-3">
      <label htmlFor={contentId} className="sr-only">
        Contenu du post
      </label>
      <Textarea
        id={contentId}
        autoFocus
        rows={3}
        maxLength={MAX_CHARS}
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />

      <AttachmentList
        published={kept}
        onRemovePublished={(media) => setRemovedIds((prev) => [...prev, media.id])}
        attachments={files.attachments}
        onRemoveAttachment={files.remove}
      />
      {video.isOpen && <VideoField video={video} />}

      <div role="alert" className="mt-2">
        {files.error && <FieldMessage size="md">{files.error}</FieldMessage>}
        {mutations.some((mutation) => mutation.isError) && (
          <FieldMessage size="md">Une erreur est survenue. Réessaie.</FieldMessage>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between">
        <AttachmentToolbar
          imageCount={files.imageCount}
          documentCount={files.documentCount}
          hasVideo={video.isOpen}
          onAddImages={files.addImages}
          onAddDocument={files.addDocument}
          onAddVideo={video.open}
        />
        <div className="flex gap-2">
          <Button type="button" variant="ghost" size="xs" onClick={close}>
            Annuler
          </Button>
          <Button type="submit" variant="chip" size="xs" disabled={!canSave}>
            {isSaving ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </div>
      </div>
    </form>
  )
}
