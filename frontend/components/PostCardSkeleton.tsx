/** Place d'une publication pendant son chargement, à la même forme qu'elle. */
export function PostCardSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse rounded-xl bg-boulio-card p-4">
      <div className="flex items-center gap-3">
        <div className="size-9 rounded-full bg-boulio-surface" />
        <div className="space-y-1.5">
          <div className="h-3 w-24 rounded-sm bg-boulio-surface" />
          <div className="h-2.5 w-16 rounded-sm bg-boulio-surface" />
        </div>
      </div>
      <div className="mt-3 space-y-2">
        <div className="h-3 w-full rounded-sm bg-boulio-surface" />
        <div className="h-3 w-4/5 rounded-sm bg-boulio-surface" />
        <div className="h-3 w-3/5 rounded-sm bg-boulio-surface" />
      </div>
      <div className="mt-4 flex gap-5">
        <div className="h-4 w-10 rounded-sm bg-boulio-surface" />
        <div className="h-4 w-10 rounded-sm bg-boulio-surface" />
        <div className="h-4 w-10 rounded-sm bg-boulio-surface" />
      </div>
    </div>
  )
}
