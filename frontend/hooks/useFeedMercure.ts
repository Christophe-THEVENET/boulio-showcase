import { useCallback, useEffect, useState } from 'react'
import { isRecord, subscribeMercure } from '@/lib/mercure'
import { useAuthStore } from '@/stores/auth-store'

/**
 * Compte les publications arrivées depuis le dernier passage, reçues sur le topic Mercure public
 * `feed/new-post`. Le flux est partagé avec le chat et les notifications : une seule connexion SSE
 * par onglet, qui se rouvre d'elle-même après une coupure (`lib/mercure`).
 */
export function useFeedMercure() {
  const [newPostCount, setNewPostCount] = useState(0)
  const userId = useAuthStore((s) => s.user?.id)

  useEffect(
    () =>
      subscribeMercure({
        topics: ['feed/new-post'],
        onEvent: (_topic, data) => {
          // Un membre voit déjà ce qu'il vient de publier
          if (!isRecord(data) || data.authorId === userId) return
          setNewPostCount((count) => count + 1)
        },
      }),
    [userId],
  )

  const reset = useCallback(() => setNewPostCount(0), [])

  return { newPostCount, reset }
}
