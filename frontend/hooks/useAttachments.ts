import { useState } from 'react'
import { compressImage } from '@/lib/compress-image'
import { ACCEPTED_DOCS, ACCEPTED_IMAGES, MAX_DOCS, MAX_DOC_SIZE, MAX_IMAGES } from '@/lib/media'

/** Fichier choisi, pas encore envoyé. */
export interface Attachment {
  id: string
  file: File
  type: 'image' | 'document'
  /** Adresse locale d'une image ; null pour un document. */
  preview: string | null
}

/** Médias déjà publiés que le post garde : ils comptent dans les limites. */
interface KeptMedia {
  images: number
  documents: number
}

const NO_MEDIA: KeptMedia = { images: 0, documents: 0 }

function release({ preview }: Attachment) {
  if (preview) URL.revokeObjectURL(preview)
}

/**
 * Fichiers joints à un post en cours d'écriture : choix, contrôles, aperçus. Les contrôles évitent un
 * envoi perdu d'avance ; le serveur les refait tous (`PostMediaService`).
 */
export function useAttachments(kept: KeptMedia = NO_MEDIA) {
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [error, setError] = useState<string | null>(null)

  const countOf = (type: Attachment['type']) => attachments.filter((a) => a.type === type).length
  const imageCount = kept.images + countOf('image')
  const documentCount = kept.documents + countOf('document')

  async function addImages(files: File[]) {
    setError(null)
    const remaining = MAX_IMAGES - imageCount
    if (remaining <= 0) {
      setError(`Maximum ${MAX_IMAGES} images par post.`)
      return
    }

    const added: Attachment[] = []
    for (const original of files.slice(0, remaining)) {
      if (!ACCEPTED_IMAGES.includes(original.type)) {
        setError('Format non accepté. JPG, PNG ou WebP uniquement.')
        continue
      }
      const file = await compressImage(original)
      added.push({ id: crypto.randomUUID(), file, type: 'image', preview: URL.createObjectURL(file) })
    }
    setAttachments((prev) => [...prev, ...added])
  }

  function addDocument(file: File) {
    setError(null)
    if (documentCount >= MAX_DOCS) {
      setError(`Maximum ${MAX_DOCS} documents par post.`)
      return
    }
    if (!ACCEPTED_DOCS.includes(file.type)) {
      setError('Format non accepté. PDF, Word ou Excel uniquement.')
      return
    }
    if (file.size > MAX_DOC_SIZE) {
      setError('Document trop volumineux. Maximum 10 Mo.')
      return
    }
    setAttachments((prev) => [...prev, { id: crypto.randomUUID(), file, type: 'document', preview: null }])
  }

  function remove(attachment: Attachment) {
    release(attachment)
    setAttachments((prev) => prev.filter((a) => a.id !== attachment.id))
  }

  function clear() {
    attachments.forEach(release)
    setAttachments([])
    setError(null)
  }

  return { attachments, imageCount, documentCount, error, addImages, addDocument, remove, clear }
}
