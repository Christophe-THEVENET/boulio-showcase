import { useState } from 'react'
import { isValidVideoUrl } from '@/lib/video'

/** Champ facultatif « vidéo » d'un post, à la création comme à la modification. */
export function useVideoUrl(initial = '') {
  const [url, setUrl] = useState(initial)
  const [isOpen, setIsOpen] = useState(initial !== '')

  const trimmed = url.trim()
  const isInvalid = trimmed !== '' && !isValidVideoUrl(trimmed)

  function clear() {
    setUrl('')
    setIsOpen(false)
  }

  return {
    url,
    setUrl,
    isOpen,
    open: () => setIsOpen(true),
    clear,
    error: isInvalid ? 'URL non reconnue. YouTube ou Dailymotion uniquement.' : null,
    /** Ce qui part au serveur : null sans vidéo. */
    value: trimmed === '' || isInvalid ? null : trimmed,
  }
}
