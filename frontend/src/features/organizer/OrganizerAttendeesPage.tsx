import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '../../components/ui/button'
import { ListSkeleton } from '../../components/ui/LoadingSkeleton'
import { ApiRequestError } from '../../lib/api'
import { useGuestEntries } from './attendeesApi'
import { OrganizerHeading, OrganizerShell } from './OrganizerShell'

export function OrganizerAttendeesPage() {
  const { eventId = '' } = useParams()
  const [page, setPage] = useState(1)
  const entries = useGuestEntries(eventId, page)
  const totalPages = entries.data
    ? Math.max(1, Math.ceil(entries.data.pagination.total / entries.data.pagination.limit))
    : 1
  const unavailable =
    entries.error instanceof ApiRequestError && [403, 404].includes(entries.error.status)

  return (
    <OrganizerShell>
      <main className="mx-auto max-w-5xl px-4 py-7 sm:px-6 lg:px-8">
        <Link to={`/organizer/events/${eventId}`} className="text-sm font-medium text-brand">
          Back to event
        </Link>
        <div className="mt-5">
          <OrganizerHeading
            eyebrow="Event management"
            title="Guest entries"
            description="Each ticket is one entry. Group tickets show the purchaser who owns them."
          />
        </div>
        {entries.isPending && <ListSkeleton label="Loading guest entries" count={3} />}
        {entries.isError && (
          <section role="alert" className="rounded-xl border border-stone-200 bg-white p-6">
            <h2 className="font-semibold">
              {unavailable ? 'Guest entries unavailable' : 'Could not load guest entries'}
            </h2>
            <p className="mt-2 text-sm text-stone-600">
              {unavailable
                ? 'This event could not be found in your organizer account.'
                : 'Check your connection and try again.'}
            </p>
            {!unavailable && (
              <Button className="mt-4" variant="outline" onClick={() => void entries.refetch()}>
                Try again
              </Button>
            )}
          </section>
        )}
        {entries.isSuccess && entries.data.pagination.total === 0 && (
          <p
            role="status"
            className="rounded-xl border border-stone-200 bg-white p-6 text-stone-600"
          >
            No tickets have been issued for this event yet.
          </p>
        )}
        {entries.isSuccess && entries.data.data.length > 0 && (
          <>
            <p className="mb-4 text-sm text-stone-600">
              {entries.data.pagination.total} ticket entries
            </p>
            <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white">
              {entries.data.data.map((entry) => (
                <li
                  key={entry._id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div>
                    <p className="font-medium">{entry.userId?.name || 'Purchaser unavailable'}</p>
                    <p className="mt-1 text-sm text-stone-600">Ticket {entry.ticketNumber}</p>
                  </div>
                  <div className="text-right text-sm">
                    <p className="font-medium capitalize">{entry.status}</p>
                    {entry.status === 'used' && entry.usedAt && (
                      <p className="mt-1 text-stone-600">
                        Checked in {new Date(entry.usedAt).toLocaleString('en-IN')}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            {totalPages > 1 && (
              <nav
                aria-label="Guest entry pages"
                className="mt-6 flex items-center justify-center gap-4"
              >
                <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  Previous
                </Button>
                <span className="text-sm text-stone-600">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  disabled={page >= totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </Button>
              </nav>
            )}
          </>
        )}
      </main>
    </OrganizerShell>
  )
}
