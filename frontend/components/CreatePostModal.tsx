import { useState, useRef, useEffect } from 'react'
import { X, ImagePlus, FileUp, Trash2, Video } from 'lucide-react'
import imageCompression from 'browser-image-compression'
import { useCreatePostMutation, useUploadMediaMutation } from '@/api/posts'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/stores/auth-store'
import { isValidVideoUrl } from '@/lib/video'
import { VideoEmbed } from '@/components/VideoEmbed'

interface CreatePostModalProps {
  open: boolean
  onClose: () => void
}

const MAX_CHARS = 2000
const MAX_IMAGES = 5
const MAX_DOCS = 3
const MAX_DOC_SIZE = 10 * 1024 * 1024 // 10 Mo
const ACCEPTED_IMAGES = ['image/jpeg', 'image/png', 'image/webp']
const ACCEPTED_DOCS = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]

interface FilePreview {
  file: File
  preview: string | null // URL objet pour images, null pour docs
  type: 'image' | 'document'
  error?: string
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`
}

export function CreatePostModal({ open, onClose }: CreatePostModalProps) {
  const [content, setContent] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [showVideoInput, setShowVideoInput] = useState(false)
  const [previews, setPreviews] = useState<FilePreview[]>([])
  const [fileError, setFileError] = useState<string | null>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const docInputRef = useRef<HTMLInputElement>(null)
  const userId = useAuthStore((s) => s.user?.id)

  const createMutation = useCreatePostMutation(userId)
  const uploadMutation = useUploadMediaMutation()

  // Fermeture au clavier — attendu de toute boîte de dialogue modale
  useEffect(() => {
    if (!open) return
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [open, onClose])

  if (!open) return null

  const images = previews.filter((p) => p.type === 'image')
  const docs = previews.filter((p) => p.type === 'document')
  const isSubmitting = createMutation.isPending || uploadMutation.isPending

  async function addImages(files: FileList) {
    setFileError(null)
    const remaining = MAX_IMAGES - images.length
    if (remaining <= 0) {
      setFileError(`Maximum ${MAX_IMAGES} images par post.`)
      return
    }

    const toAdd = Array.from(files).slice(0, remaining)
    const newPreviews: FilePreview[] = []

    for (const file of toAdd) {
      if (!ACCEPTED_IMAGES.includes(file.type)) {
        setFileError('Format non accepté. JPG, PNG ou WebP uniquement.')
        continue
      }

      let compressed = file
      try {
        compressed = await imageCompression(file, {
          maxSizeMB: 1,
          maxWidthOrHeight: 1920,
          useWebWorker: true,
        })
      } catch {
        // Si la compression échoue on garde le fichier original
      }

      newPreviews.push({
        file: compressed,
        preview: URL.createObjectURL(compressed),
        type: 'image',
      })
    }

    setPreviews((prev) => [...prev, ...newPreviews])
  }

  function addDoc(file: File) {
    setFileError(null)

    if (docs.length >= MAX_DOCS) {
      setFileError(`Maximum ${MAX_DOCS} documents par post.`)
      return
    }
    if (!ACCEPTED_DOCS.includes(file.type)) {
      setFileError('Format non accepté. PDF, Word ou Excel uniquement.')
      return
    }
    if (file.size > MAX_DOC_SIZE) {
      setFileError('Document trop volumineux. Maximum 10 Mo.')
      return
    }

    setPreviews((prev) => [...prev, { file, preview: null, type: 'document' }])
  }

  function removeFile(index: number) {
    setPreviews((prev) => {
      const updated = [...prev]
      const item = updated[index]
      if (item.preview) URL.revokeObjectURL(item.preview)
      updated.splice(index, 1)
      return updated
    })
  }

  const videoError = videoUrl && !isValidVideoUrl(videoUrl)
    ? 'URL non reconnue. YouTube ou Dailymotion uniquement.'
    : null

  async function handleSubmit() {
    if (!content.trim() || isSubmitting || videoError) return

    const trimmedVideo = videoUrl.trim()
    const post = await createMutation.mutateAsync({
      content: content.trim(),
      videoUrl: trimmedVideo && isValidVideoUrl(trimmedVideo) ? trimmedVideo : null,
    })

    if (previews.length > 0) {
      const files = previews.map((p) => p.file)
      await uploadMutation.mutateAsync({ postId: post.id, files })
    }

    // Cleanup previews
    previews.forEach((p) => { if (p.preview) URL.revokeObjectURL(p.preview) })
    setContent('')
    setVideoUrl('')
    setShowVideoInput(false)
    setPreviews([])
    setFileError(null)
    onClose()
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleSubmit()
  }

  const remaining = MAX_CHARS - content.length
  const isOverLimit = remaining < 0

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-post-title"
        className="w-full max-w-lg rounded-2xl bg-boulio-card p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="mb-4 flex items-center justify-between">
          <h2 id="create-post-title" className="font-comfortaa text-lg font-bold text-boulio-text">
            Nouveau post
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-boulio-muted transition-colors hover:bg-boulio-surface hover:text-boulio-text"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        {/* Textarea */}
        <textarea
          autoFocus
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Partagez quelque chose avec la communauté..."
          aria-label="Contenu du post"
          rows={4}
          className="w-full resize-y rounded-xl bg-boulio-base px-4 py-3 text-sm font-lato leading-relaxed text-boulio-text placeholder:text-boulio-muted/60 focus:outline-none focus:ring-1 focus:ring-boulio-primary/40 min-h-[100px] max-h-[300px]"
        />

        {/* Prévisualisations images */}
        {images.length > 0 && (
          <ul className="mt-3 grid grid-cols-5 gap-2" aria-label="Images à publier">
            {images.map((p, i) => (
              <li key={i} className="relative aspect-square overflow-hidden rounded-lg">
                <img src={p.preview!} alt="" decoding="async" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeFile(previews.indexOf(p))}
                  aria-label={`Retirer l'image ${p.file.name}`}
                  className="absolute right-1 top-1 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80"
                >
                  <X size={10} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* Prévisualisation document */}
        {docs.length > 0 && (
          <ul aria-label="Documents à publier">
            {docs.map((p, i) => (
              <li
                key={i}
                className="mt-3 flex items-center gap-3 rounded-xl border border-boulio-primary/10 bg-boulio-surface px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-lato font-medium text-boulio-text">
                    {p.file.name}
                  </p>
                  <p className="text-[11px] font-lato text-boulio-muted">
                    {formatSize(p.file.size)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeFile(previews.indexOf(p))}
                  aria-label={`Retirer le document ${p.file.name}`}
                  className="shrink-0 cursor-pointer text-boulio-muted transition-colors hover:text-boulio-danger"
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* Champ vidéo */}
        {showVideoInput && (
          <div className="mt-3 space-y-2">
            <div className="flex items-center gap-2">
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="YouTube ou Dailymotion"
                aria-label="URL de la vidéo (YouTube ou Dailymotion)"
                aria-invalid={!!videoError}
                aria-describedby={videoError ? 'create-post-video-error' : undefined}
                className="flex-1 rounded-lg bg-boulio-base px-3 py-2 text-sm font-lato text-boulio-text placeholder:text-boulio-muted/50 focus:outline-none focus:ring-1 focus:ring-boulio-primary/40"
              />
              <button
                type="button"
                onClick={() => { setVideoUrl(''); setShowVideoInput(false) }}
                aria-label="Retirer la vidéo"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-boulio-muted transition-colors hover:text-boulio-danger"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
            {videoError && (
              <p id="create-post-video-error" role="alert" className="text-[11px] font-lato text-boulio-danger">{videoError}</p>
            )}
            {videoUrl && !videoError && <VideoEmbed url={videoUrl} />}
          </div>
        )}

        {/* Erreur fichier */}
        {fileError && (
          <p role="alert" className="mt-2 text-xs font-lato text-boulio-danger">{fileError}</p>
        )}

        {/* Footer */}
        <footer className="mt-4 flex items-center justify-between">
          {/* Actions fichiers */}
          <div className="flex items-center gap-1">
            <input
              ref={imageInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="hidden"
              onChange={(e) => e.target.files && addImages(e.target.files)}
            />
            <div className="group relative">
              <button
                type="button"
                disabled={images.length >= MAX_IMAGES}
                onClick={() => imageInputRef.current?.click()}
                aria-label={`Ajouter des photos (${images.length} sur ${MAX_IMAGES})`}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-boulio-muted transition-colors hover:bg-boulio-surface hover:text-boulio-primary disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ImagePlus size={16} aria-hidden="true" />
              </button>
              <div aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-lato text-gray-900 shadow-lg opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-hover:delay-[1000ms]">
                Photos ({images.length}/{MAX_IMAGES})
                <div className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-white" />
              </div>
            </div>

            <input
              ref={docInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.xls,.xlsx"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && addDoc(e.target.files[0])}
            />
            <div className="group relative">
              <button
                type="button"
                disabled={docs.length >= MAX_DOCS}
                onClick={() => docInputRef.current?.click()}
                aria-label={`Ajouter un document (${docs.length} sur ${MAX_DOCS})`}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-boulio-muted transition-colors hover:bg-boulio-surface hover:text-boulio-primary disabled:cursor-not-allowed disabled:opacity-30"
              >
                <FileUp size={16} aria-hidden="true" />
              </button>
              <div aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-lato text-gray-900 shadow-lg opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-hover:delay-[1000ms]">
                Documents ({docs.length}/{MAX_DOCS})
                <div className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-white" />
              </div>
            </div>

            <div className="group relative">
              <button
                type="button"
                disabled={showVideoInput}
                onClick={() => setShowVideoInput(true)}
                aria-label="Ajouter une vidéo (1 maximum)"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-boulio-muted transition-colors hover:bg-boulio-surface hover:text-boulio-primary disabled:cursor-not-allowed disabled:opacity-30"
              >
                <Video size={16} aria-hidden="true" />
              </button>
              <div aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-lato text-gray-900 shadow-lg opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-hover:delay-[1000ms]">
                Vidéo (1 max)
                <div className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-white" />
              </div>
            </div>

            <span className="ml-1 text-[11px] font-lato text-boulio-muted" aria-live="polite">
              {remaining < 200 && (
                <span className={isOverLimit ? 'text-boulio-danger' : ''}>
                  {remaining}
                  <span className="sr-only"> caractères restants</span>
                </span>
              )}
            </span>
          </div>

          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Annuler
            </Button>
            <Button
              variant="accent"
              size="sm"
              disabled={!content.trim() || isOverLimit || isSubmitting}
              onClick={handleSubmit}
            >
              {isSubmitting ? 'Publication...' : 'Publier'}
            </Button>
          </div>
        </footer>

        {(createMutation.isError || uploadMutation.isError) && (
          <p role="alert" className="mt-2 text-xs font-lato text-boulio-danger">
            Une erreur est survenue. Réessaie.
          </p>
        )}
      </div>
    </div>
  )
}
