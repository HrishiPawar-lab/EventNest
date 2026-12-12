import { LuArrowUpRight } from 'react-icons/lu'
import { Link } from 'react-router-dom'
import { categories, type EventCategory } from './catalog'

const tiles: Record<EventCategory, { description: string; layout: string; featured?: boolean }> = {
  Music: {
    description: 'Find your next live set',
    layout: 'col-span-2 row-span-2',
    featured: true,
  },
  Food: { description: 'Taste something new', layout: 'col-span-2' },
  Arts: { description: 'See it differently', layout: 'col-span-1' },
  Sports: { description: 'Feel every moment', layout: 'col-span-1' },
  Technology: { description: 'Meet new ideas', layout: 'col-span-2' },
  Workshops: { description: 'Learn by doing', layout: 'col-span-2', featured: true },
}

export function CategoryBento() {
  return (
    <section
      aria-labelledby="event-types-title"
      className="mx-auto grid max-w-[1440px] gap-10 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.4fr)] lg:items-center lg:gap-16 lg:px-8"
    >
      <div className="max-w-md">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
          Explore by interest
        </p>
        <h2
          id="event-types-title"
          className="mt-4 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl"
        >
          Find your kind of event.
        </h2>
        <p className="mt-4 text-base leading-7 text-stone-600">
          There is always something happening. Start with what you love, or try something new.
        </p>
        <Link
          to="/explore"
          className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-brand hover:text-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Browse all events <LuArrowUpRight aria-hidden="true" />
        </Link>
      </div>
      <div className="grid auto-rows-[116px] grid-cols-2 gap-3 sm:auto-rows-[126px] sm:grid-cols-4">
        {categories.map((category, index) => {
          const tile = tiles[category]
          return (
            <Link
              key={category}
              to={`/explore?category=${encodeURIComponent(category)}`}
              aria-label={`Browse ${category} events`}
              className={`group flex flex-col justify-between overflow-hidden rounded-2xl p-4 transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:transition-none sm:p-5 ${tile.featured ? 'bg-brand text-paper hover:bg-brand-dark focus-visible:bg-brand-dark' : 'bg-surface text-ink hover:bg-brand hover:text-paper focus-visible:bg-brand focus-visible:text-paper'} ${tile.layout}`}
            >
              <span
                className={`flex items-start justify-between text-[11px] font-semibold tracking-[0.16em] ${tile.featured ? 'text-paper/65' : 'text-stone-400 group-hover:text-paper/65 group-focus-visible:text-paper/65'}`}
              >
                {String(index + 1).padStart(2, '0')}
                <LuArrowUpRight aria-hidden="true" className="size-4" />
              </span>
              <span>
                <span className="block text-lg font-semibold tracking-tight sm:text-xl">
                  {category}
                </span>
                <span
                  className={`mt-1 block text-xs sm:text-sm ${tile.featured ? 'text-paper/75' : 'text-stone-500 group-hover:text-paper/75 group-focus-visible:text-paper/75'}`}
                >
                  {tile.description}
                </span>
              </span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
