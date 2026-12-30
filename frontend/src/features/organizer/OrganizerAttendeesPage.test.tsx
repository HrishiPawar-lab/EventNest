import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { OrganizerAttendeesPage } from './OrganizerAttendeesPage'

const eventId = '507f191e810c19729de860eb'

vi.mock('@clerk/react', () => ({
  useAuth: () => ({ getToken: async () => 'test-token' }),
  useUser: () => ({ user: { id: 'clerk-owner' } }),
}))

function renderPage() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter initialEntries={[`/organizer/events/${eventId}/attendees`]}>
        <Routes>
          <Route path="/organizer/events/:eventId/attendees" element={<OrganizerAttendeesPage />} />
        </Routes>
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

it('loads owned ticket entries and pages without displaying purchaser email', async () => {
  const requests: Array<{ page: string | null; token: string | null }> = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, options: RequestInit = {}) => {
      const target = new URL(url)
      requests.push({
        page: target.searchParams.get('page'),
        token: new Headers(options.headers).get('Authorization'),
      })
      const second = target.searchParams.get('page') === '2'
      return new Response(
        JSON.stringify({
          data: second
            ? [{ _id: 'ticket-2', ticketNumber: 'EN-002', status: 'valid', userId: null }]
            : [
                {
                  _id: 'ticket-1',
                  ticketNumber: 'EN-001',
                  status: 'used',
                  usedAt: '2026-12-31T10:00:00.000Z',
                  userId: { name: 'Ada Lovelace', email: 'private@example.com' },
                },
              ],
          pagination: { page: second ? 2 : 1, limit: 20, total: 21 },
        }),
      )
    }),
  )
  renderPage()
  expect(await screen.findByText('Ada Lovelace')).toBeTruthy()
  expect(screen.getByText('Ticket EN-001')).toBeTruthy()
  expect(screen.getByText(/Checked in/)).toBeTruthy()
  expect(screen.queryByText('private@example.com')).toBeNull()
  await userEvent.setup().click(screen.getByRole('button', { name: 'Next' }))
  expect(await screen.findByText('Purchaser unavailable')).toBeTruthy()
  expect(screen.getByText('Page 2 of 2')).toBeTruthy()
  expect(requests).toEqual([
    { page: '1', token: 'Bearer test-token' },
    { page: '2', token: 'Bearer test-token' },
  ])
})

it('shows an empty state when no tickets have been issued', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(JSON.stringify({ data: [], pagination: { page: 1, limit: 20, total: 0 } })),
    ),
  )
  renderPage()
  expect(await screen.findByText('No tickets have been issued for this event yet.')).toBeTruthy()
})

it('does not expose a foreign event guest list after an ownership error', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(
          JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Sensitive backend detail' } }),
          { status: 404 },
        ),
    ),
  )
  renderPage()
  expect(await screen.findByText('Guest entries unavailable')).toBeTruthy()
  expect(screen.queryByText('Sensitive backend detail')).toBeNull()
  expect(screen.queryByText(/Ticket EN-/)).toBeNull()
})

it('offers a retry after a temporary API error', async () => {
  let calls = 0
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      calls += 1
      return calls === 1
        ? new Response(
            JSON.stringify({ error: { code: 'INTERNAL_ERROR', message: 'Unavailable' } }),
            {
              status: 500,
            },
          )
        : new Response(JSON.stringify({ data: [], pagination: { page: 1, limit: 20, total: 0 } }))
    }),
  )
  renderPage()
  await userEvent.setup().click(await screen.findByRole('button', { name: 'Try again' }))
  expect(await screen.findByText('No tickets have been issued for this event yet.')).toBeTruthy()
  expect(calls).toBe(2)
})
