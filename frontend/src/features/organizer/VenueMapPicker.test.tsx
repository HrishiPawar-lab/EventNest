import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { VenueMapPicker } from './VenueMapPicker'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('places the venue pin from an explicit current-location request', async () => {
  const getCurrentPosition = vi.fn((success: PositionCallback) =>
    success({
      coords: { latitude: 19.076, longitude: 72.8777, accuracy: 24 },
    } as GeolocationPosition),
  )
  vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } })
  const onChange = vi.fn()
  render(<VenueMapPicker coordinates={null} onChange={onChange} />)
  await userEvent.setup().click(screen.getByRole('button', { name: 'Use my current location' }))
  expect(getCurrentPosition).toHaveBeenCalledTimes(1)
  expect(getCurrentPosition).toHaveBeenCalledWith(expect.any(Function), expect.any(Function), {
    enableHighAccuracy: true,
    timeout: 15_000,
    maximumAge: 0,
  })
  expect(onChange).toHaveBeenCalledWith([72.8777, 19.076])
  expect(screen.getByText(/within about 24 metres/)).toBeTruthy()
})
