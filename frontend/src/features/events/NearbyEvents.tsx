import { useCallback, useEffect, useState } from 'react'
import { LuMapPin } from 'react-icons/lu'
import { Button } from '../../components/ui/button'
import { EventGridSkeleton } from '../../components/ui/LoadingSkeleton'
import { EventCard } from './EventCard'
import { useNearbyEvents } from './api'

type Location = { latitude: number; longitude: number }

export function NearbyEvents() {
  const [location, setLocation] = useState<Location | null>(null)
  const [status, setStatus] = useState<'locating' | 'ready' | 'unavailable'>('locating')
  const [requestId, setRequestId] = useState(0)
  const nearby = useNearbyEvents(location)

  const requestLocation = useCallback(() => setRequestId((id) => id + 1), [])

  useEffect(() => {
    if (!navigator.geolocation) {
      setStatus('unavailable')
      return
    }
    let active = true
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!active) return
        setLocation({
          latitude: Number(coords.latitude.toFixed(4)),
          longitude: Number(coords.longitude.toFixed(4)),
        })
        setStatus('ready')
      },
      () => {
        if (active) setStatus('unavailable')
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    )
    return () => {
      active = false
    }
  }, [requestId])

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-brand">
            <LuMapPin aria-hidden="true" /> Around you
          </p>
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Events near you</h2>
          <p className="mt-2 text-sm text-stone-600">
            Your location is used to sort nearby events and is not saved to your profile.
          </p>
        </div>
        {status === 'unavailable' && navigator.geolocation && (
          <Button type="button" variant="outline" onClick={requestLocation}>
            Try location again
          </Button>
        )}
      </div>
      {status === 'locating' && <p role="status">Finding your location...</p>}
      {status === 'unavailable' && (
        <p role="status" className="text-sm text-stone-600">
          Location is unavailable. Allow location access in your browser to find nearby events.
        </p>
      )}
      {status === 'ready' && nearby.isPending && <EventGridSkeleton />}
      {status === 'ready' && nearby.isError && (
        <div role="alert" className="text-sm text-red-700">
          Nearby events could not be loaded.{' '}
          <Button type="button" variant="outline" onClick={() => void nearby.refetch()}>
            Try again
          </Button>
        </div>
      )}
      {status === 'ready' && nearby.isSuccess && nearby.data.length === 0 && (
        <p role="status" className="text-sm text-stone-600">
          No upcoming events near you yet.
        </p>
      )}
      {status === 'ready' && nearby.isSuccess && nearby.data.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {nearby.data.map((event) => (
            <div key={event.id}>
              <EventCard event={event} />
              {event.distanceKm !== undefined && (
                <p className="mt-2 text-xs text-stone-600">
                  About {event.distanceKm.toFixed(event.distanceKm < 10 ? 1 : 0)} km away
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
