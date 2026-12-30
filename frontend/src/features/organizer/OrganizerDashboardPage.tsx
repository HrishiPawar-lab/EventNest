import { LuArrowRight, LuCalendarDays, LuMapPin, LuPlus, LuScanLine } from 'react-icons/lu'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/button'
import { ListSkeleton } from '../../components/ui/LoadingSkeleton'
import { eventDate } from '../events/catalog'
import { useOrganizerDashboard, useOwnedEvents, useOwnedVenues } from './api'
import { OrganizerHeading, OrganizerShell } from './OrganizerShell'

export function OrganizerDashboardPage() {
  const events = useOwnedEvents()
  const venues = useOwnedVenues()
  const summary = useOrganizerDashboard()

  return (
    <OrganizerShell>
      <main className="mx-auto max-w-[1280px] px-4 py-7 sm:px-6 lg:px-8">
        <OrganizerHeading
          eyebrow="Workspace overview"
          title="Organizer dashboard"
          description="Manage your real venues, events, and guest entry."
          action={
            <Button asChild>
              <Link to="/organizer/events/new">
                <LuPlus aria-hidden="true" /> Create event
              </Link>
            </Button>
          }
        />
        <section aria-label="Organizer activity" className="mb-6">
          <h2 className="mb-3 text-lg font-semibold">Your activity</h2>
          {summary.isPending && <ListSkeleton label="Loading organizer activity" count={2} />}
          {summary.isError && (
            <div role="alert" className="rounded-xl border border-red-200 bg-white p-5">
              <p className="text-sm text-red-700">Could not load your activity.</p>
              <Button
                type="button"
                variant="outline"
                className="mt-3"
                onClick={() => void summary.refetch()}
              >
                Try again
              </Button>
            </div>
          )}
          {summary.isSuccess && (
            <>
              {summary.data.eventCount === 0 && (
                <p role="status" className="mb-3 text-sm text-stone-600">
                  No event activity yet. Create a venue, then plan your first event.
                </p>
              )}
              <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {[
                  ['Venues', summary.data.venueCount],
                  ['Events', summary.data.eventCount],
                  ['Published', summary.data.publishedCount],
                  ['Tickets sold', summary.data.soldTickets],
                  ['Successful payments', summary.data.successfulPayments],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl border border-stone-200 bg-white p-4">
                    <dt className="text-xs text-stone-600">{label}</dt>
                    <dd className="mt-2 text-2xl font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </section>
        <div className="grid gap-4 sm:grid-cols-3">
          <Link
            to="/organizer/events"
            className="rounded-xl border border-stone-200 bg-white p-5 hover:border-brand"
          >
            <LuCalendarDays aria-hidden="true" className="size-6 text-brand" />
            <h2 className="mt-3 font-semibold">My events</h2>
            <p className="mt-1 text-sm text-stone-600">
              {events.isSuccess
                ? `${events.data.pagination.total} event records`
                : 'View your events'}
            </p>
          </Link>
          <Link
            to="/organizer/venues"
            className="rounded-xl border border-stone-200 bg-white p-5 hover:border-brand"
          >
            <LuMapPin aria-hidden="true" className="size-6 text-brand" />
            <h2 className="mt-3 font-semibold">Venues</h2>
            <p className="mt-1 text-sm text-stone-600">Manage places used for your events</p>
          </Link>
          <Link
            to="/organizer/check-in"
            className="rounded-xl border border-stone-200 bg-white p-5 hover:border-brand"
          >
            <LuScanLine aria-hidden="true" className="size-6 text-brand" />
            <h2 className="mt-3 font-semibold">Guest check-in</h2>
            <p className="mt-1 text-sm text-stone-600">Scan and validate ticket QR codes</p>
          </Link>
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-stone-200 bg-white p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Recent events</h2>
              <Link to="/organizer/events" className="text-sm font-medium text-brand">
                View all <LuArrowRight aria-hidden="true" className="inline" />
              </Link>
            </div>
            {events.isPending && <ListSkeleton label="Loading your events" count={2} />}
            {events.isError && (
              <p role="alert" className="mt-4 text-sm text-red-700">
                {events.error.message}
              </p>
            )}
            {events.isSuccess && events.data.data.length === 0 && (
              <p className="mt-4 text-sm text-stone-600">
                No events yet. Create a venue, then plan one.
              </p>
            )}
            {events.isSuccess && (
              <ul className="mt-3 divide-y divide-stone-100">
                {events.data.data.slice(0, 5).map((event) => (
                  <li key={event._id}>
                    <Link
                      to={`/organizer/events/${event._id}`}
                      className="flex justify-between gap-3 py-3 text-sm hover:text-brand"
                    >
                      <span className="font-medium">{event.name}</span>
                      <span className="shrink-0 text-stone-500">{eventDate(event.startDate)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="rounded-xl border border-stone-200 bg-white p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Your venues</h2>
              <Link to="/organizer/venues" className="text-sm font-medium text-brand">
                View all <LuArrowRight aria-hidden="true" className="inline" />
              </Link>
            </div>
            {venues.isPending && <ListSkeleton label="Loading your venues" count={2} />}
            {venues.isError && (
              <p role="alert" className="mt-4 text-sm text-red-700">
                {venues.error.message}
              </p>
            )}
            {venues.isSuccess && venues.data.data.length === 0 && (
              <p className="mt-4 text-sm text-stone-600">No venues yet.</p>
            )}
            {venues.isSuccess && (
              <ul className="mt-3 divide-y divide-stone-100">
                {venues.data.data.slice(0, 5).map((venue) => (
                  <li key={venue._id} className="flex justify-between gap-3 py-3 text-sm">
                    <span className="font-medium">{venue.name}</span>
                    <span className="text-stone-500">{venue.address.city}</span>
                  </li>
                ))}
              </ul>
            )}
            <Button asChild variant="outline" className="mt-5">
              <Link to="/organizer/venues/new">Create venue</Link>
            </Button>
          </section>
        </div>
      </main>
    </OrganizerShell>
  )
}
