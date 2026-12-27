import { useRef } from 'react'
import { FileUp, ImagePlus, Video } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip } from '@/components/ui/tooltip'
import { ACCEPTED_IMAGES, MAX_DOCS, MAX_IMAGES } from '@/lib/media'

interface AttachmentToolbarProps {
  imageCount: number
  documentCount: number
  hasVideo: boolean
  onAddImages: (files: File[]) => void
  onAddDocument: (file: File) => void
  onAddVideo: () => void
}

/** Boutons « photo », « document » et « vidéo » d'un post en cours d'écriture. */
export function AttachmentToolbar({
  imageCount,
  documentCount,
  hasVideo,
  onAddImages,
  onAddDocument,
  onAddVideo,
}: AttachmentToolbarProps) {
  const imageInputRef = useRef<HTMLInputElement>(null)
  const documentInputRef = useRef<HTMLInputElement>(null)

  return (
    <div className="flex items-center gap-1">
      <input
        ref={imageInputRef}
        type="file"
        aria-label="Photos à joindre"
        accept={ACCEPTED_IMAGES.join(',')}
        multiple
        className="hidden"
        onChange={(e) => onAddImages(Array.from(e.target.files ?? []))}
      />
      <Tooltip label={`Photos (${imageCount}/${MAX_IMAGES})`} className="z-10">
        <Button
          type="button"
          variant="tool"
          size="tool"
          disabled={imageCount >= MAX_IMAGES}
          onClick={() => imageInputRef.current?.click()}
          aria-label={`Ajouter des photos (${imageCount} sur ${MAX_IMAGES})`}
        >
          <ImagePlus size={16} />
        </Button>
      </Tooltip>

      <input
        ref={documentInputRef}
        type="file"
        aria-label="Document à joindre"
        accept=".pdf,.doc,.docx,.xls,.xlsx"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && onAddDocument(e.target.files[0])}
      />
      <Tooltip label={`Documents (${documentCount}/${MAX_DOCS})`} className="z-10">
        <Button
          type="button"
          variant="tool"
          size="tool"
          disabled={documentCount >= MAX_DOCS}
          onClick={() => documentInputRef.current?.click()}
          aria-label={`Ajouter un document (${documentCount} sur ${MAX_DOCS})`}
        >
          <FileUp size={16} />
        </Button>
      </Tooltip>

      <Tooltip label="Vidéo (1 max)" className="z-10">
        <Button
          type="button"
          variant="tool"
          size="tool"
          disabled={hasVideo}
          onClick={onAddVideo}
          aria-label="Ajouter une vidéo (1 maximum)"
        >
          <Video size={16} />
        </Button>
      </Tooltip>
    </div>
  )
}
