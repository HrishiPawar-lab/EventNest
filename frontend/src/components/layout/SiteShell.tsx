import { useAuth, useClerk } from '@clerk/react'
import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { LuUserRound } from 'react-icons/lu'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Button } from '../ui/button'
import { clearDestination } from '../../features/auth/returnTo'
import { useOrganizerAccess } from '../../features/organizer/api'
import { ApiRequestError } from '../../lib/api'

const HeaderSearch = lazy(() =>
  import('./HeaderSearch').then(({ HeaderSearch }) => ({ default: HeaderSearch })),
)

const links = [
  { to: '/', label: 'Home' },
  { to: '/explore', label: 'Explore' },
  { to: '/wishlist', label: 'Wishlist' },
  { to: '/tickets', label: 'My Tickets' },
]

const footerGroups = [
  {
    title: 'Discover',
    links: [
      { to: '/explore', label: 'All events' },
      { to: '/search', label: 'Search the catalog' },
      { to: '/wishlist', label: 'Saved events' },
    ],
  },
  {
    title: 'Organize',
    links: [
      { to: '/become-organizer', label: 'Host an event' },
      { to: '/organizer/events', label: 'Organizer workspace' },
    ],
  },
  {
    title: 'Your account',
    links: [
      { to: '/tickets', label: 'Your tickets' },
      { to: '/profile', label: 'Your profile' },
      { to: '/settings', label: 'Account settings' },
    ],
  },
]

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link
      to="/"
      className={`nav-flip brand-flip inline-flex items-center text-xl font-semibold tracking-[-0.04em] ${light ? 'text-white' : 'text-ink'}`}
    >
      <span className="nav-flip-window">
        <span className="nav-flip-track">
          <span>EventNest</span>
          <span aria-hidden="true">EventNest</span>
        </span>
      </span>
    </Link>
  )
}

export function PreviewNotice({ children }: { children?: ReactNode }) {
  return (
    <p className="border-b border-stone-200 bg-stone-50 px-4 py-1.5 text-center text-[11px] font-normal text-stone-500">
      {children ||
        'Explore a preview of EventNest. Event listings, bookings, and organizer metrics shown here are examples.'}
    </p>
  )
}

export function SiteShell({
  children,
  preview = true,
}: {
  children: ReactNode
  preview?: boolean
}) {
  const { isLoaded, isSignedIn } = useAuth()
  const { signOut } = useClerk()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const [compact, setCompact] = useState(false)

  useEffect(() => {
    const update = () => setCompact(window.scrollY > 32)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  async function leave() {
    try {
      clearDestination()
      await signOut({ redirectUrl: '/' })
    } catch {
      setSignOutError('Could not sign out. Please try again.')
    }
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      {preview && <PreviewNotice />}
      <header data-compact={compact} className="sticky top-0 z-30 h-[72px]">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 border-b border-white/10 bg-[#050607f2] transition-opacity duration-200 motion-reduce:transition-none ${compact ? 'opacity-0' : 'opacity-100'}`}
        />
        <div
          className={`relative mx-auto w-[calc(100%-1.5rem)] max-w-[1150px] rounded-2xl border backdrop-blur-md transition-[transform,background-color,border-color,box-shadow] duration-[260ms] ease-out motion-reduce:transition-none sm:w-[calc(100%-3rem)] ${compact ? 'translate-y-3 border-white/20 bg-[#101319e8] shadow-[0_16px_44px_rgba(0,0,0,0.45)]' : 'translate-y-1 border-transparent bg-transparent'}`}
        >
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-7">
            <Brand />
            <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
              {links.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  className={({ isActive }) =>
                    `nav-flip rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${isActive ? 'text-brand' : 'text-stone-600 hover:text-ink'}`
                  }
                >
                  <span className="nav-flip-window">
                    <span className="nav-flip-track">
                      <span>{label}</span>
                      <span aria-hidden="true">{label}</span>
                    </span>
                  </span>
                </NavLink>
              ))}
            </nav>
            <div className="hidden items-center gap-2 lg:flex">
              <Suspense
                fallback={<div aria-hidden="true" className="hidden h-10 w-[145px] xl:block" />}
              >
                <HeaderSearch />
              </Suspense>
              {isLoaded && isSignedIn ? (
                <details
                  className="group relative"
                  onToggle={(event) => setAccountOpen(event.currentTarget.open)}
                  onMouseEnter={(event) => {
                    if (window.matchMedia?.('(hover: hover)').matches)
                      event.currentTarget.open = true
                  }}
                  onMouseLeave={(event) => {
                    if (window.matchMedia?.('(hover: hover)').matches)
                      event.currentTarget.open = false
                  }}
                >
                  <summary
                    aria-label="Account menu"
                    className="flex size-10 cursor-pointer list-none items-center justify-center rounded-full border border-white/25 bg-white/5 text-stone-600 hover:border-brand/60 hover:text-ink"
                  >
                    <LuUserRound aria-hidden="true" className="size-5" />
                  </summary>
                  <div className="absolute right-0 top-full w-56 pt-2">
                    <div className="rounded-xl border border-stone-200 bg-surface/95 p-2 shadow-2xl backdrop-blur-xl">
                      <MenuLink to="/profile" label="My profile" />
                      <MenuLink to="/tickets" label="My tickets" />
                      <MenuLink to="/wishlist" label="Wishlist" />
                      {accountOpen && <OrganizerMenuLink />}
                      <button
                        onClick={leave}
                        className="flex w-full items-center rounded-lg px-3 py-2 text-left text-sm text-stone-600 hover:bg-stone-100"
                      >
                        Sign out
                      </button>
                      {signOutError && (
                        <p role="alert" className="px-3 pb-1 text-xs text-red-700">
                          {signOutError}
                        </p>
                      )}
                    </div>
                  </div>
                </details>
              ) : (
                <>
                  <Link
                    to={`/sign-in?return_to=${encodeURIComponent(location.pathname + location.search)}`}
                    className="rounded-full bg-[#f6f7f4] px-4 py-2 text-sm font-semibold text-black hover:bg-[#dfe4da]"
                  >
                    Sign in
                  </Link>
                  <Button asChild size="sm">
                    <Link to="/sign-up">Join EventNest</Link>
                  </Button>
                </>
              )}
            </div>
            <button
              type="button"
              aria-label="Toggle navigation"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(!mobileOpen)}
              className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium lg:hidden"
            >
              {mobileOpen ? 'Close' : 'Menu'}
            </button>
          </div>
          {mobileOpen && (
            <nav
              aria-label="Mobile navigation"
              className="border-t border-white/10 bg-[#0b0e13]/95 p-3 backdrop-blur-2xl lg:hidden"
            >
              {links.map(({ to, label }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-lg px-3 py-2 text-[15px] font-medium hover:bg-stone-100"
                >
                  {label}
                </Link>
              ))}
              <Link
                to="/search"
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm font-medium hover:bg-stone-100"
              >
                Search events
              </Link>
              <Link
                to={isSignedIn ? '/profile' : '/sign-in'}
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-3 py-2 text-[15px] font-medium hover:bg-stone-100"
              >
                {isSignedIn ? 'My profile' : 'Sign in'}
              </Link>
              {isSignedIn && <OrganizerMenuLink mobile onSelect={() => setMobileOpen(false)} />}
            </nav>
          )}
        </div>
      </header>
      {children}
      <footer className="bg-[#11151b]">
        <div className="mx-auto max-w-[1440px] px-4 pb-7 pt-14 sm:px-6 sm:pt-16 lg:px-8">
          <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))] lg:gap-10">
            <div className="max-w-sm">
              <Brand />
              <h2 className="mt-5 text-2xl font-semibold tracking-tight">Make your next plan.</h2>
              <p className="mt-3 text-sm leading-6 text-stone-500">
                Discover events, save your favorites, and keep every ticket in one place.
              </p>
              <Link
                to="/explore"
                className="mt-6 inline-flex rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-paper hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Discover events
              </Link>
            </div>
            {footerGroups.map((group) => (
              <nav key={group.title} aria-label={`${group.title} footer links`}>
                <h2 className="text-sm font-semibold text-ink">{group.title}</h2>
                <ul className="mt-5 space-y-3">
                  {group.links.map((link) => (
                    <li key={link.to}>
                      <Link
                        to={link.to}
                        className="text-sm text-stone-500 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
          <div className="mt-14 flex flex-col justify-between gap-2 border-t border-white/10 pt-6 text-xs text-stone-400 sm:flex-row">
            <p>© {new Date().getFullYear()} EventNest</p>
            <p>Discover events. Make plans. Show up.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

function MenuLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="block rounded-lg px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
    >
      {label}
    </Link>
  )
}

function OrganizerMenuLink({
  mobile = false,
  onSelect,
}: {
  mobile?: boolean
  onSelect?: () => void
}) {
  const access = useOrganizerAccess()
  const className = mobile
    ? 'block rounded-lg px-3 py-2 text-[15px] font-medium hover:bg-stone-100'
    : 'block rounded-lg px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100'

  if (access.isPending)
    return (
      <span role="status" className={className}>
        Checking organizer access...
      </span>
    )
  if (access.isError && !(access.error instanceof ApiRequestError && access.error.status === 403)) {
    return (
      <button type="button" className={className} onClick={() => void access.refetch()}>
        Retry organizer access
      </button>
    )
  }
  const isOrganizer = access.isSuccess
  return (
    <Link
      to={isOrganizer ? '/organizer/events' : '/become-organizer'}
      onClick={onSelect}
      className={className}
    >
      {isOrganizer ? 'Manage events' : 'Become an organizer'}
    </Link>
  )
}
