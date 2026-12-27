import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { useDeletePostMutation } from '@/api/posts'
import { Button } from '@/components/ui/button'
import { useClickOutside } from '@/hooks/useClickOutside'

interface PostMenuProps {
  postId: number
  authorId: number
  onEdit: () => void
}

/** Ce que l'auteur peut faire de sa publication : la modifier, ou la supprimer après confirmation. */
export function PostMenu({ postId, authorId, onEdit }: PostMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isConfirming, setIsConfirming] = useState(false)
  const menuId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const deleteMutation = useDeletePostMutation(authorId)

  function close() {
    setIsOpen(false)
    setIsConfirming(false)
  }

  useClickOutside([rootRef], close, isOpen)

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || !isOpen) return
    close()
    triggerRef.current?.focus()
  }

  function handleEdit() {
    close()
    onEdit()
  }

  return (
    <div ref={rootRef} className="relative" onKeyDown={handleKeyDown}>
      <Button
        ref={triggerRef}
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={() => (isOpen ? close() : setIsOpen(true))}
        aria-label="Options de la publication"
        aria-expanded={isOpen}
        aria-controls={menuId}
      >
        <MoreHorizontal size={16} />
      </Button>

      {isOpen && (
        <div
          id={menuId}
          className="absolute right-0 top-full z-(--z-popover) mt-1 w-44 overflow-hidden rounded-xl border border-boulio-primary/10 bg-boulio-card shadow-lg"
        >
          {isConfirming ? (
            <div className="p-3">
              <p className="mb-2 text-xs font-lato text-boulio-text">Supprimer ce post ?</p>
              <div className="flex gap-2">
                {/* Le bouton « Supprimer » vient de disparaître : le focus passe au choix sans risque */}
                <Button autoFocus type="button" variant="ghost" size="xs" onClick={close} className="flex-1">
                  Annuler
                </Button>
                <Button
                  type="button"
                  variant="danger-ghost"
                  size="xs"
                  onClick={() => deleteMutation.mutate(postId)}
                  disabled={deleteMutation.isPending}
                  className="flex-1"
                >
                  {deleteMutation.isPending ? 'Suppression…' : 'Confirmer'}
                </Button>
              </div>
            </div>
          ) : (
            <>
              <Button type="button" variant="menu" size="menu" onClick={handleEdit}>
                <Pencil size={14} />
                Modifier
              </Button>
              <Button type="button" variant="menu" tone="danger" size="menu" onClick={() => setIsConfirming(true)}>
                <Trash2 size={14} />
                Supprimer
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
