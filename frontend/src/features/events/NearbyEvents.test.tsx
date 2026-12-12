import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NearbyEvents } from './NearbyEvents'

vi.mock('./EventCard', () => ({
  EventCard: ({ event }: { event: { title: string } }) => <p>{event.title}</p>,
}))

function renderNearby() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <NearbyEvents />
    </QueryClientProvider>,
  )
}

describe('nearby event discovery', () => {
  beforeEach(() => vi.stubEnv('VITE_API_BASE_URL', 'http://api.test'))
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('requests browser location and shows nearby events in distance order', async () => {
    const getCurrentPosition = vi.fn((success: PositionCallback) =>
      success({ coords: { latitude: 19.076, longitude: 72.8777 } } as GeolocationPosition),
    )
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } })
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      expect(String(input)).toContain('latitude=19.076&longitude=72.8777')
      return new Response(
        JSON.stringify({
          data: [
            {
              _id: 'event-near',
              name: 'Nearby Night',
              startDate: '2027-02-20T18:00:00Z',
              endDate: '2027-02-20T21:00:00Z',
              ticketPrice: 200,
              distanceMeters: 1200,
            },
          ],
        }),
      )
    })
    vi.stubGlobal('fetch', fetcher)
    renderNearby()
    expect(getCurrentPosition).toHaveBeenCalledTimes(1)
    expect(await screen.findByText('Nearby Night')).toBeTruthy()
    expect(screen.getByText('About 1.2 km away')).toBeTruthy()
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('keeps discovery usable when location is denied', async () => {
    vi.stubGlobal('navigator', {
      geolocation: {
        getCurrentPosition: (_success: PositionCallback, error: PositionErrorCallback) =>
          error({ code: 1 } as GeolocationPositionError),
      },
    })
    const fetcher = vi.fn()
    vi.stubGlobal('fetch', fetcher)
    renderNearby()
    expect(await screen.findByText(/Location is unavailable/)).toBeTruthy()
    await waitFor(() => expect(fetcher).not.toHaveBeenCalled())
  })
})
