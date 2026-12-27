import { X } from 'lucide-react'
import { PendingDocument } from '@/components/PendingDocument'
import { Button } from '@/components/ui/button'
import type { Attachment } from '@/hooks/useAttachments'
import type { PostMedia } from '@/types/post'

interface AttachmentListProps {
  /** Fichiers choisis, pas encore envoyés. */
  attachments: Attachment[]
  onRemoveAttachment: (attachment: Attachment) => void
  /** Médias déjà publiés, quand on modifie un post. */
  published?: PostMedia[]
  onRemovePublished?: (media: PostMedia) => void
}

/** Fichiers d'un post en cours d'écriture : vignettes des images, puis lignes des documents. */
export function AttachmentList({ attachments, onRemoveAttachment, published = [], onRemovePublished }: AttachmentListProps) {
  const files = [
    ...published.map((media) => ({
      key: `media-${media.id}`,
      type: media.type,
      name: media.originalName,
      mimeType: media.mimeType,
      size: media.size,
      src: media.url,
      onRemove: () => onRemovePublished?.(media),
    })),
    ...attachments.map((attachment) => ({
      key: attachment.id,
      type: attachment.type,
      name: attachment.file.name,
      mimeType: attachment.file.type,
      size: attachment.file.size,
      src: attachment.preview ?? undefined,
      onRemove: () => onRemoveAttachment(attachment),
    })),
  ]
  const images = files.filter((file) => file.type === 'image')
  const documents = files.filter((file) => file.type === 'document')

  return (
    <>
      {images.length > 0 && (
        <ul aria-label="Images du post" className="mt-3 grid grid-cols-5 gap-2">
          {images.map(({ key, name, src, onRemove }) => (
            <li key={key} className="relative aspect-square overflow-hidden rounded-lg">
              <img src={src} alt="" width={96} height={96} decoding="async" className="size-full object-cover" />
              <Button
                type="button"
                variant="overlay"
                size="icon-xs"
                onClick={onRemove}
                aria-label={`Retirer l'image ${name}`}
                className="absolute right-1 top-1"
              >
                <X size={12} />
              </Button>
            </li>
          ))}
        </ul>
      )}

      {documents.length > 0 && (
        <ul aria-label="Documents du post" className="mt-3 space-y-2">
          {documents.map(({ key, name, mimeType, size, onRemove }) => (
            <li key={key}>
              <PendingDocument name={name} mimeType={mimeType} size={size} title="" onRemove={onRemove} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
