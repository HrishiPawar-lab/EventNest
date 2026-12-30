import { Button } from '../../components/ui/button'
import { ListSkeleton } from '../../components/ui/LoadingSkeleton'
import { useEventAnalytics } from './api'

export function EventAnalyticsPanel({ eventId }: { eventId: string }) {
  const analytics = useEventAnalytics(eventId)

  return (
    <section
      aria-label="Event analytics"
      className="mt-6 rounded-xl border border-stone-200 bg-white p-6"
    >
      <h2 className="text-lg font-semibold">Event analytics</h2>
      <p className="mt-1 text-sm text-stone-600">Ticket and reservation activity for this event.</p>
      {analytics.isPending && <ListSkeleton label="Loading event analytics" count={2} />}
      {analytics.isError && (
        <div role="alert" className="mt-4">
          <p className="text-sm text-red-700">Could not load event analytics.</p>
          <Button
            type="button"
            variant="outline"
            className="mt-3"
            onClick={() => void analytics.refetch()}
          >
            Try again
          </Button>
        </div>
      )}
      {analytics.isSuccess && (
        <>
          {analytics.data.ticketsSold === 0 && analytics.data.activeHolds === 0 && (
            <p role="status" className="mt-4 text-sm text-stone-600">
              No sold tickets or active holds right now.
            </p>
          )}
          <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['Tickets sold', analytics.data.ticketsSold],
              ['Checked in', analytics.data.ticketCounts.used],
              ['Active holds', analytics.data.activeHolds],
              ['Available', analytics.data.available],
              ['Capacity', analytics.data.maxAttendees],
              ['Successful payments', analytics.data.successfulPayments],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg bg-stone-50 p-4">
                <dt className="text-xs text-stone-600">{label}</dt>
                <dd className="mt-1 text-xl font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </section>
  )
}
