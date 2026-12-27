import { useEffect, useState } from 'react'
import { useFollowMutation, useUnfollowMutation } from '@/api/users'
import { Button } from '@/components/ui/button'
import { Tooltip } from '@/components/ui/tooltip'
import type { PostUser } from '@/types/post'

interface FollowButtonProps {
  user: PostUser
  /** Membre connecté, qui suit ou ne suit plus `user`. */
  viewerId: number
}

export function FollowButton({ user, viewerId }: FollowButtonProps) {
  const [isFollowed, setIsFollowed] = useState(user.isFollowedByMe)
  const followMutation = useFollowMutation(user.id, user.pseudo, viewerId)
  const unfollowMutation = useUnfollowMutation(user.id, user.pseudo, viewerId)

  // Le même auteur a pu être suivi depuis une autre de ses publications
  useEffect(() => setIsFollowed(user.isFollowedByMe), [user.isFollowedByMe])

  function handleToggle() {
    const mutation = isFollowed ? unfollowMutation : followMutation
    setIsFollowed(!isFollowed)
    mutation.mutate(undefined, { onError: () => setIsFollowed(isFollowed) })
  }

  return (
    <Tooltip
      label={isFollowed ? 'Ne plus suivre cet utilisateur' : 'Suivre pour voir ses prochains posts'}
      align="end"
      className="z-10 shrink-0"
    >
      <Button
        type="button"
        variant={isFollowed ? 'chip' : 'tag'}
        size="xs"
        onClick={handleToggle}
        disabled={followMutation.isPending || unfollowMutation.isPending}
        aria-pressed={isFollowed}
      >
        {isFollowed ? 'Suivi' : 'Suivre'}
      </Button>
    </Tooltip>
  )
}
