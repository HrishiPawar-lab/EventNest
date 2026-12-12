import { LuArrowRight, LuMapPin } from 'react-icons/lu'
import { Link } from 'react-router-dom'
import { SiteShell } from '../../components/layout/SiteShell'
import { Button } from '../../components/ui/button'
import { EventGridSkeleton } from '../../components/ui/LoadingSkeleton'
import { EventAurora } from '../../components/effects/EventAurora'
import { type Event } from './catalog'
import { useEvents } from './api'
import { CategoryBento } from './CategoryBento'
import { CategorySpotlight } from './CategorySpotlight'
import { EventCard } from './EventCard'
import { NearbyEvents } from './NearbyEvents'

function EventRail({ events }: { events: Event[] }) {
  return (
    <div className="-mr-4 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 pr-4 sm:mr-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:pr-0 lg:grid-cols-4">
      {events.map((event) => (
        <div
          key={event.id}
          className="w-[72vw] max-w-[300px] shrink-0 snap-start sm:w-auto sm:max-w-none"
        >
          <EventCard event={event} />
        </div>
      ))}
    </div>
  )
}

export function DiscoverPage() {
  const events = useEvents()
  const highlights = events.data?.data.slice(0, 4) ?? []
  const more = events.data?.data.slice(4, 8) ?? []

  return (
    <SiteShell>
      <main>
        <section className="mx-auto max-w-[1600px] px-3 pt-4 sm:px-5 lg:px-6">
          <div className="aurora-stage rounded-[28px] text-white">
            <EventAurora />
            <div className="relative z-10 mx-auto flex min-h-[640px] max-w-5xl flex-col items-center justify-center px-5 py-20 text-center sm:min-h-[690px] sm:px-8">
              <h1 className="max-w-3xl text-3xl font-medium leading-[1.1] tracking-[-0.04em] sm:text-5xl lg:text-[54px]">
                Discover unforgettable <span className="text-brand">events.</span>
              </h1>
              <p className="mt-5 max-w-xl text-[15px] leading-7 text-stone-600 sm:text-lg">
                The best nights, new ideas, great food, and everything in between. Find your next
                moment here.
              </p>
              <div className="mt-9 flex flex-wrap justify-center gap-3">
                <Button asChild size="lg" className="rounded-full px-7">
                  <Link to="/explore">
                    Explore events <LuArrowRight aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="rounded-full border-white/25 bg-white/5 px-7 text-white hover:bg-white/10"
                >
                  <Link to="/become-organizer">Host an event</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-brand">
                Handpicked for you
              </p>
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                This season's highlights
              </h2>
            </div>
            <Link
              to="/explore"
              className="hidden items-center gap-2 text-[15px] font-medium text-ink hover:text-brand sm:inline-flex"
            >
              Explore all <LuArrowRight aria-hidden="true" />
            </Link>
          </div>
          {events.isPending && <EventGridSkeleton />}
          {events.isError && (
            <div role="alert" className="rounded-xl border border-red-200 bg-white p-6">
              <p>Events could not be loaded. {events.error.message}</p>
              <Button
                type="button"
                variant="outline"
                className="mt-4"
                onClick={() => events.refetch()}
              >
                Try again
              </Button>
            </div>
          )}
          {events.isSuccess && !highlights.length && (
            <p role="status" className="py-12 text-stone-600">
              No upcoming events yet. Check back soon.
            </p>
          )}
          {highlights.length > 0 && <EventRail events={highlights} />}
          <Link
            to="/explore"
            className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-brand sm:hidden"
          >
            Explore all <LuArrowRight aria-hidden="true" />
          </Link>
        </section>

        <NearbyEvents />

        <CategorySpotlight
          category="Music"
          title="The best nights sound better live."
          description="From intimate sets to full rooms singing along, find a show that stays with you."
          image="/images/concert.jpg"
        />

        <CategoryBento />

        <section className="bg-white">
          <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-[1fr_auto] lg:items-center lg:px-8">
            <div>
              <p className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-brand">
                <LuMapPin aria-hidden="true" /> Around you
              </p>
              <h2 className="text-2xl font-semibold sm:text-3xl">
                Every city has a story. Find yours.
              </h2>
              <p className="mt-2 max-w-xl text-stone-600">
                From intimate workshops to stadium nights, explore the events people will talk about
                tomorrow.
              </p>
            </div>
            <Button asChild size="lg">
              <Link to="/explore">
                Find an event <LuArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </section>

        <CategorySpotlight
          category="Food"
          title="Follow your appetite."
          description="Meet the cooks, tastes, and places that make a day out worth sharing."
          image="/images/food.jpg"
          imageFirst
        />

        {(more.length > 0 || events.isPending) && (
          <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-brand">
                  More to explore
                </p>
                <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  Make room for something new
                </h2>
              </div>
            </div>
            {events.isPending ? <EventGridSkeleton /> : <EventRail events={more} />}
          </section>
        )}
      </main>
    </SiteShell>
  )
}
