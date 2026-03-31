import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuthStore } from '@/stores/auth-store'

const MERCURE_URL = import.meta.env.VITE_MERCURE_PUBLIC_URL as string

/**
 * Subscribes to the public Mercure topic `feed/new-post`.
 * Returns the count of new posts since the last reset, and a reset function.
 * Ignores posts created by the current user (they already see their own post).
 */
export function useFeedMercure() {
    const [newPostCount, setNewPostCount] = useState(0)
    const userId = useAuthStore((s) => s.user?.id)
    const userIdRef = useRef(userId)
    userIdRef.current = userId

    useEffect(() => {
        let es: EventSource | null = null
        let reconnectTimeout: ReturnType<typeof setTimeout> | null = null

        const connect = () => {
            if (es) {
                es.close()
                es = null
            }

            const url = new URL(MERCURE_URL)
            url.searchParams.set('topic', 'feed/new-post')

            es = new EventSource(url.toString(), { withCredentials: true })

            es.onmessage = (event: MessageEvent) => {
                try {
                    const data = JSON.parse(event.data as string) as { authorId?: number }
                    // Ne pas compter ses propres posts
                    if (data.authorId === userIdRef.current) return
                    setNewPostCount((c) => c + 1)
                } catch {
                    // ignore
                }
            }

            es.onerror = () => {
                es?.close()
                es = null
                reconnectTimeout = setTimeout(connect, 5000)
            }
        }

        connect()

        return () => {
            es?.close()
            if (reconnectTimeout) clearTimeout(reconnectTimeout)
        }
    }, [])

    const reset = useCallback(() => setNewPostCount(0), [])

    return { newPostCount, reset }
}
