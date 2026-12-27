import { useState } from 'react'

/** Ce que ce hook demande à une mutation TanStack Query. */
interface PostMutation {
  mutate: (postId: number, options: { onError: () => void }) => void
}

interface Options {
  postId: number
  isActive: boolean
  count: number
  activate: PostMutation
  deactivate: PostMutation
}

/**
 * Bascule optimiste d'une réaction (j'aime, repartage) : l'écran change tout de suite, et revient
 * en arrière si l'appel échoue.
 */
export function useOptimisticToggle({ postId, activate, deactivate, ...initial }: Options) {
  const [isActive, setIsActive] = useState(initial.isActive)
  const [count, setCount] = useState(initial.count)

  function apply(next: boolean) {
    setIsActive(next)
    setCount((n) => n + (next ? 1 : -1))
  }

  function toggle() {
    const next = !isActive
    apply(next)
    const mutation = next ? activate : deactivate
    mutation.mutate(postId, { onError: () => apply(!next) })
  }

  return { isActive, count, toggle }
}
