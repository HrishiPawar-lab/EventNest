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
    success({ coords: { latitude: 19.076, longitude: 72.8777 } } as GeolocationPosition),
  )
  vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } })
  const onChange = vi.fn()
  render(<VenueMapPicker coordinates={null} onChange={onChange} />)
  await userEvent.setup().click(screen.getByRole('button', { name: 'Use my current location' }))
  expect(getCurrentPosition).toHaveBeenCalledTimes(1)
  expect(onChange).toHaveBeenCalledWith([72.8777, 19.076])
})
