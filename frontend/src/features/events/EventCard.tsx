import { useAuth } from '@clerk/react'
import { useState } from 'react'
import { LuCalendarDays, LuHeart } from 'react-icons/lu'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { signInPathFor } from '../auth/returnTo'
import { eventDate, formatPrice, type Event } from './catalog'
import { useWishlist } from './wishlist'

export function WishlistButton({
  eventId,
  className = '',
  borderless = false,
}: {
  eventId: string
  className?: string
  borderless?: boolean
}) {
  const { isSignedIn } = useAuth()
  const { ids, toggle, isChanging } = useWishlist()
  const navigate = useNavigate()
  const location = useLocation()
  const saved = ids.includes(eventId)
  const [saveError, setSaveError] = useState(false)

  function onClick() {
    if (!isSignedIn) {
      navigate(signInPathFor(location))
      return
    }
    setSaveError(false)
    void toggle(eventId).catch(() => setSaveError(true))
  }

  return (
    <span className={className}>
      <span className="relative inline-flex">
        <button
          type="button"
          aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          aria-pressed={saved}
          aria-busy={isChanging}
          disabled={isChanging}
          onClick={onClick}
          className={`inline-flex size-9 items-center justify-center rounded-full transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${borderless ? 'bg-[#0b0e13dd] text-white' : 'border border-stone-200 bg-white text-stone-700 hover:border-brand'}`}
        >
          <LuHeart
            aria-hidden="true"
            className={`size-4 ${saved ? 'fill-brand text-brand' : ''}`}
          />
        </button>
        {saveError && (
          <span
            role="alert"
            className="absolute right-0 top-11 z-10 w-52 rounded-md border border-red-200 bg-white p-2 text-xs text-red-700"
          >
            Could not update your wishlist. Please try again.
          </span>
        )}
      </span>
    </span>
  )
}

export function EventCard({ event }: { event: Event }) {
  return (
    <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-2xl bg-surface">
      <div className="relative aspect-[4/5] overflow-hidden bg-stone-100">
        <Link
          to={`/events/${event.id}`}
          aria-label={`View ${event.title}`}
          className="block size-full focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand"
        >
          {event.image ? (
            <img src={event.image} alt="" loading="lazy" className="size-full object-cover" />
          ) : (
            <span className="flex size-full items-center justify-center bg-stone-200 text-stone-500">
              <LuCalendarDays aria-hidden="true" className="size-10" />
            </span>
          )}
        </Link>
        <WishlistButton eventId={event.id} borderless className="absolute right-3 top-3" />
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand">
          {event.category}
        </p>
        <Link
          to={`/events/${event.id}`}
          className="mt-1.5 line-clamp-2 text-lg font-semibold leading-[1.4] tracking-tight text-ink hover:text-brand focus-visible:outline-2 focus-visible:outline-brand"
        >
          {event.title}
        </Link>
        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
          <p className="min-w-0 line-clamp-1 text-[13px] leading-5 text-stone-500">
            {eventDate(event.date)} · {event.time}
          </p>
          <p className="shrink-0 text-lg font-semibold leading-6 text-brand">
            {formatPrice(event.price)}
          </p>
        </div>
      </div>
    </article>
  )
}
