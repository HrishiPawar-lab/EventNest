import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from './router'
import { eventId, installTestApi, paymentId, ticketId } from './testApi'

vi.mock('@clerk/react', () => ({
  useAuth: () => ({ isLoaded: true, isSignedIn: true, getToken: async () => 'test-token' }),
  useUser: () => ({
    isLoaded: true,
    user: {
      id: 'user-preview',
      firstName: 'Ada',
      lastName: 'Lovelace',
      primaryEmailAddress: {
        emailAddress: 'ada@example.com',
        verification: { status: 'verified' },
      },
    },
  }),
  useClerk: () => ({ signOut: vi.fn() }),
}))

beforeEach(() => {
  vi.stubGlobal('fetch', installTestApi())
  vi.stubGlobal('scrollTo', vi.fn())
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('screen routes', () => {
  it('organizer overview links to live management and check-in', async () => {
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <MemoryRouter initialEntries={['/organizer']}>
          <AppRoutes />
        </MemoryRouter>
      </QueryClientProvider>,
    )
    expect(
      await screen.findByRole('heading', { name: 'Organizer dashboard' }, { timeout: 5000 }),
    ).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Create event' }).getAttribute('href')).toBe(
      '/organizer/events/new',
    )
    expect(
      screen
        .getByRole('link', { name: 'Guest check-in Scan and validate ticket QR codes' })
        .getAttribute('href'),
    ).toBe('/organizer/check-in')
    expect(screen.queryByText('Example events for layout preview')).toBeNull()
  })

  it.each(['/organizer/venues/new', '/organizer/preview/venues/new'])(
    'sends an attendee away from organizer management at %s',
    async (path) => {
      const fetcher = vi.fn(
        async () =>
          new Response(JSON.stringify({ error: { code: 'FORBIDDEN', message: 'Forbidden' } }), {
            status: 403,
          }),
      )
      vi.stubGlobal('fetch', fetcher)
      render(
        <QueryClientProvider
          client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
        >
          <MemoryRouter initialEntries={[path]}>
            <AppRoutes />
          </MemoryRouter>
        </QueryClientProvider>,
      )

      expect(
        await screen.findByRole('heading', { name: 'Make your next event happen.' }),
      ).toBeTruthy()
      expect(screen.queryByRole('button', { name: 'Create venue' })).toBeNull()
      expect(fetcher).toHaveBeenCalledWith(
        expect.stringContaining('/api/organizer/events?limit=1'),
        expect.anything(),
      )
    },
  )

  it('scrolls to the top after navigating to another page', async () => {
    const user = userEvent.setup()
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <MemoryRouter initialEntries={['/']}>
          <AppRoutes />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    await screen.findByRole('link', { name: 'Browse all events' })
    const callsBeforeNavigation = vi.mocked(window.scrollTo).mock.calls.length
    await user.click(screen.getByRole('link', { name: 'Browse all events' }))
    await screen.findByRole('heading', { name: 'Explore events' }, { timeout: 5000 })
    await waitFor(() =>
      expect(vi.mocked(window.scrollTo).mock.calls.length).toBeGreaterThan(callsBeforeNavigation),
    )
    expect(vi.mocked(window.scrollTo).mock.lastCall).toEqual([0, 0])

    const callsAfterNavigation = vi.mocked(window.scrollTo).mock.calls.length
    await user.click(screen.getByRole('button', { name: 'Food' }))
    expect(vi.mocked(window.scrollTo).mock.calls.length).toBe(callsAfterNavigation)
  })

  it.each([
    ['/', 'Discover unforgettable events.'],
    ['/explore', 'Explore events'],
    ['/search?q=music', 'Search results'],
    [`/events/${eventId}`, 'Afterglow Live'],
    [`/booking/review/${eventId}?quantity=2`, 'Review your tickets'],
    [`/checkout/${eventId}?quantity=2`, 'Checkout'],
    [`/booking/confirmation/${eventId}?paymentId=${paymentId}`, 'Your tickets are confirmed'],
    ['/tickets', 'My tickets'],
    [`/tickets/${ticketId}`, 'Afterglow Live'],
    ['/wishlist', 'Your wishlist'],
    ['/profile', 'Welcome, Ada'],
    ['/verify-phone', 'Welcome, Ada'],
    ['/settings', 'Account settings'],
    ['/become-organizer', 'Make your next event happen.'],
    ['/organizer', 'Organizer dashboard'],
    ['/organizer/check-in', 'QR check-in'],
    ['/organizer/preview', 'Organizer dashboard'],
    ['/organizer/preview/events', 'My events'],
    ['/organizer/preview/events/new', 'Create an event'],
    ['/organizer/preview/events/afterglow-live/edit', 'My events'],
    ['/organizer/preview/events/afterglow-live', 'My events'],
    ['/organizer/preview/attendees', 'Organizer dashboard'],
    ['/organizer/preview/check-in', 'QR check-in'],
    ['/organizer/preview/venues', 'Venues'],
    ['/organizer/preview/venues/new', 'Create a venue'],
    ['/organizer/preview/venues/harbour-arena/edit', 'Venues'],
    ['/organizer/preview/analytics', 'Organizer dashboard'],
    ['/organizers/good-nights-collective', 'Explore events'],
  ])('renders %s', async (path, heading) => {
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>
      </QueryClientProvider>,
    )
    expect(
      await screen.findByRole('heading', { level: 1, name: heading }, { timeout: 5000 }),
    ).toBeTruthy()
  })
})
