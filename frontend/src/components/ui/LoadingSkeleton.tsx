import { SiteShell } from '../layout/SiteShell'

function Block({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block rounded-md bg-stone-200 motion-safe:animate-pulse ${className}`}
    />
  )
}

export function EventGridSkeleton({
  count = 4,
  className = '',
}: {
  count?: number
  className?: string
}) {
  return (
    <div role="status" aria-label="Loading events" className={className}>
      <span className="sr-only">Loading events...</span>
      <div aria-hidden="true" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="overflow-hidden rounded-xl bg-white">
            <Block className="aspect-[4/5] w-full rounded-none" />
            <div className="space-y-3 p-4">
              <Block className="h-3 w-1/4" />
              <Block className="h-6 w-4/5" />
              <div className="flex justify-between gap-3 pt-1">
                <Block className="h-4 w-1/2" />
                <Block className="h-5 w-1/4" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ListSkeleton({
  label = 'Loading content',
  count = 3,
  className = '',
}: {
  label?: string
  count?: number
  className?: string
}) {
  return (
    <div role="status" aria-label={label} className={`grid gap-3 ${className}`}>
      <span className="sr-only">{label}...</span>
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="flex gap-4 rounded-xl border border-stone-200 bg-white p-5"
        >
          <Block className="size-16 shrink-0" />
          <div className="w-full space-y-3 py-1">
            <Block className="h-3 w-20" />
            <Block className="h-5 w-2/3" />
            <Block className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function DetailSkeleton({
  label = 'Loading details',
  booking = false,
}: {
  label?: string
  booking?: boolean
}) {
  return (
    <div
      role="status"
      aria-label={label}
      className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8"
    >
      <span className="sr-only">{label}...</span>
      <Block className="mb-8 h-4 w-32" />
      <Block className="mb-3 h-4 w-24" />
      <Block className="mb-4 h-9 w-2/3 max-w-lg" />
      <Block className="mb-8 h-4 w-4/5 max-w-2xl" />
      <div
        className={`grid gap-6 ${booking ? 'lg:grid-cols-[1fr_360px]' : 'lg:grid-cols-[minmax(0,1.6fr)_minmax(320px,0.8fr)]'}`}
      >
        <div className="space-y-5">
          <Block className={booking ? 'h-48 w-full' : 'aspect-[1.8] w-full'} />
          <Block className="h-5 w-1/3" />
          <Block className="h-4 w-4/5" />
          <Block className="h-4 w-2/3" />
        </div>
        <div className="space-y-5 rounded-xl border border-stone-200 bg-white p-6">
          <Block className="h-4 w-1/3" />
          <Block className="h-8 w-1/2" />
          <Block className="h-4 w-3/4" />
          <Block className="h-4 w-2/3" />
          <Block className="mt-8 h-10 w-full" />
        </div>
      </div>
    </div>
  )
}

export function PageLoadingSkeleton() {
  return (
    <SiteShell>
      <DetailSkeleton label="Loading page" />
    </SiteShell>
  )
}
