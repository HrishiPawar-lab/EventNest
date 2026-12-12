import { LuArrowUpRight } from 'react-icons/lu'
import { Link } from 'react-router-dom'
import type { EventCategory } from './catalog'

type SpotlightProps = {
  category: EventCategory
  title: string
  description: string
  image: string
  imageFirst?: boolean
}

export function CategorySpotlight({
  category,
  title,
  description,
  image,
  imageFirst = false,
}: SpotlightProps) {
  return (
    <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
      <div className="grid overflow-hidden rounded-[28px] bg-surface md:grid-cols-2">
        <div className="flex flex-col items-start justify-center px-6 py-12 sm:px-10 lg:px-14 lg:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
            {category} events
          </p>
          <h2 className="mt-4 max-w-md text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
            {title}
          </h2>
          <p className="mt-4 max-w-md text-base leading-7 text-stone-600">{description}</p>
          <Link
            to={`/explore?category=${encodeURIComponent(category)}`}
            className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-brand hover:text-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Explore {category.toLowerCase()} <LuArrowUpRight aria-hidden="true" />
          </Link>
        </div>
        <div
          className={`relative min-h-[280px] bg-stone-100 sm:min-h-[360px] md:min-h-[430px] ${imageFirst ? 'md:order-first' : ''}`}
        >
          <img
            src={image}
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full object-cover"
          />
        </div>
      </div>
    </section>
  )
}
