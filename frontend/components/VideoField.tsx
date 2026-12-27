import { useId } from 'react'
import { X } from 'lucide-react'
import { VideoEmbed } from '@/components/VideoEmbed'
import { Button } from '@/components/ui/button'
import { FieldMessage } from '@/components/ui/field-message'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { useVideoUrl } from '@/hooks/useVideoUrl'

interface VideoFieldProps {
  video: ReturnType<typeof useVideoUrl>
}

/** Adresse de la vidéo d'un post, avec son aperçu dès qu'elle est reconnue. */
export function VideoField({ video }: VideoFieldProps) {
  const fieldId = useId()
  const errorId = useId()

  return (
    <div className="mt-3 space-y-1">
      <Label htmlFor={fieldId}>Vidéo YouTube ou Dailymotion</Label>
      <div className="flex items-center gap-2">
        <Input
          id={fieldId}
          type="url"
          value={video.url}
          onChange={(e) => video.setUrl(e.target.value)}
          placeholder="https://"
          aria-invalid={video.error !== null}
          aria-describedby={errorId}
        />
        <Button type="button" variant="ghost" size="icon-sm" onClick={video.clear} aria-label="Retirer la vidéo" className="shrink-0">
          <X size={14} />
        </Button>
      </div>
      <FieldMessage id={errorId}>{video.error}</FieldMessage>
      {video.value && <VideoEmbed url={video.value} />}
    </div>
  )
}
