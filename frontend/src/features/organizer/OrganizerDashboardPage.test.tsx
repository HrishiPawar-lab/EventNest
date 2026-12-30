import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { OrganizerDashboardPage } from './OrganizerDashboardPage'

vi.mock('@clerk/react', () => ({
  useAuth: () => ({ isLoaded: true, isSignedIn: true, getToken: async () => 'test-token' }),
  useUser: () => ({ user: { id: 'clerk-owner' } }),
  useClerk: () => ({ signOut: vi.fn() }),
}))

function renderDashboard() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter>
        <OrganizerDashboardPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => vi.stubEnv('VITE_API_BASE_URL', 'http://localhost:4000'))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it('shows backend organizer activity without assuming payment amount units', async () => {
  const fetcher = vi.fn(async (url: string) => {
    const path = new URL(url).pathname
    if (path === '/api/organizer/dashboard')
      return new Response(
        JSON.stringify({
          data: {
            venueCount: 2,
            eventCount: 4,
            publishedCount: 3,
            soldTickets: 18,
            successfulPayments: 12,
            paidAmount: 99999,
          },
        }),
      )
    return new Response(JSON.stringify({ data: [], pagination: { page: 1, limit: 20, total: 0 } }))
  })
  vi.stubGlobal('fetch', fetcher)
  renderDashboard()
  const activity = await screen.findByRole('region', { name: 'Organizer activity' })
  await screen.findByText('18')
  expect(activity.textContent).toContain('Tickets sold18')
  expect(activity.textContent).toContain('Successful payments12')
  expect(activity.textContent).not.toContain('99999')
  expect(fetcher).toHaveBeenCalledWith(
    'http://localhost:4000/api/organizer/dashboard',
    expect.anything(),
  )
})

it('allows retry after a reporting request fails', async () => {
  let attempts = 0
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (new URL(url).pathname === '/api/organizer/dashboard') {
        attempts += 1
        if (attempts === 1)
          return new Response(JSON.stringify({ error: { code: 'OFFLINE' } }), { status: 503 })
        return new Response(
          JSON.stringify({
            data: {
              venueCount: 0,
              eventCount: 0,
              publishedCount: 0,
              soldTickets: 0,
              successfulPayments: 0,
              paidAmount: 0,
            },
          }),
        )
      }
      return new Response(
        JSON.stringify({ data: [], pagination: { page: 1, limit: 20, total: 0 } }),
      )
    }),
  )
  renderDashboard()
  const alert = await screen.findByRole('alert')
  await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }))
  expect(
    await screen.findByText('No event activity yet. Create a venue, then plan your first event.'),
  ).toBeTruthy()
  expect(attempts).toBe(2)
  expect(alert.textContent).toContain('Could not load your activity')
})
