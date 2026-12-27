import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FieldMessage } from '@/components/ui/field-message'

interface CommentFormProps {
  /** Nom du champ, repris en indication quand il est vide. */
  label: string
  submitLabel: string
  /** Vrai quand le champ paraît à l'écran : il prend alors le focus. */
  isShown: boolean
  /** Rejette si l'envoi échoue : la saisie reste en place. */
  onSend: (content: string) => Promise<unknown>
}

/** Saisie d'un commentaire ou d'une réponse, sur une ligne. */
export function CommentForm({ label, submitLabel, isShown, onSend }: CommentFormProps) {
  const [content, setContent] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [hasFailed, setHasFailed] = useState(false)
  const fieldId = useId()
  const errorId = useId()
  const fieldRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isShown) fieldRef.current?.focus()
  }, [isShown])

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault()
    if (!content.trim() || isSending) return

    setIsSending(true)
    setHasFailed(false)
    try {
      await onSend(content.trim())
      setContent('')
    } catch {
      setHasFailed(true)
    } finally {
      setIsSending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex items-center gap-2 rounded-lg bg-boulio-surface px-3 py-2 focus-within:ring-1 focus-within:ring-boulio-primary">
        <label htmlFor={fieldId} className="sr-only">
          {label}
        </label>
        <input
          ref={fieldRef}
          id={fieldId}
          type="text"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={`${label}…`}
          aria-invalid={hasFailed}
          aria-describedby={hasFailed ? errorId : undefined}
          className="flex-1 bg-transparent text-xs font-lato text-boulio-text focus:outline-none"
        />
        <Button
          type="submit"
          variant="chip"
          size="icon-xs"
          disabled={!content.trim() || isSending}
          aria-label={submitLabel}
          className="shrink-0"
        >
          <ArrowRight size={13} />
        </Button>
      </div>
      <div role="alert">
        {hasFailed && <FieldMessage id={errorId}>L'envoi a échoué. Réessaie.</FieldMessage>}
      </div>
    </form>
  )
}
