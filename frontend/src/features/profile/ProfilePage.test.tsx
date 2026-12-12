import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ProfilePage } from './ProfilePage'
import { rememberDestination } from '../auth/returnTo'

const clerkState = vi.hoisted(() => ({ signOut: vi.fn() }))
vi.mock('@clerk/react', () => ({
  useUser: () => ({ user: { id: 'user-ada', firstName: 'Ada' } }),
  useAuth: () => ({ isLoaded: true, isSignedIn: true, getToken: async () => 'test-token' }),
  useClerk: () => ({ signOut: clerkState.signOut }),
}))

function renderProfile() {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('account session controls', () => {
  beforeEach(() => {
    sessionStorage.clear()
    clerkState.signOut.mockReset()
    vi.stubEnv('VITE_API_BASE_URL', 'http://localhost:4000')
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: { code: 'FORBIDDEN', message: 'Forbidden' } }), {
          status: 403,
        }),
      ),
    )
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('logs out through Clerk and clears a pending destination', async () => {
    clerkState.signOut.mockResolvedValue(undefined)
    rememberDestination('/account?eventId=evt_42')
    renderProfile()
    await userEvent.setup().click(screen.getByLabelText('Account menu'))
    await userEvent.setup().click(screen.getByRole('button', { name: 'Sign out' }))
    await waitFor(() => expect(clerkState.signOut).toHaveBeenCalledWith({ redirectUrl: '/' }))
    expect(sessionStorage.length).toBe(0)
  })

  it('shows account details without a phone prompt', () => {
    renderProfile()
    expect(screen.getByText('Email verified')).toBeTruthy()
    expect(screen.queryByText(/phone/i)).toBeNull()
  })

  it('turns the header into a floating glass bar after scrolling', () => {
    Object.defineProperty(window, 'scrollY', { configurable: true, writable: true, value: 0 })
    renderProfile()
    const header = screen.getByRole('banner')
    expect(header.getAttribute('data-compact')).toBe('false')
    window.scrollY = 100
    fireEvent.scroll(window)
    expect(header.getAttribute('data-compact')).toBe('true')
    expect(header.querySelector('.translate-y-3')).toBeTruthy()
    window.scrollY = 0
    fireEvent.scroll(window)
    expect(header.getAttribute('data-compact')).toBe('false')
  })

  it('keeps the account name out of the header and opens its menu on hover', async () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true }))
    renderProfile()
    const summary = screen.getByLabelText('Account menu')
    expect(summary.textContent).not.toContain('Ada')
    const menu = summary.closest('details')
    expect(menu).toBeTruthy()
    fireEvent.mouseEnter(menu!)
    expect(await screen.findByRole('link', { name: 'My profile' })).toBeTruthy()
    fireEvent.mouseLeave(menu!)
    expect(menu!.open).toBe(false)
  })

  it('shows a recoverable error when Clerk sign-out fails', async () => {
    clerkState.signOut.mockRejectedValue(new Error('Offline'))
    renderProfile()
    await userEvent.setup().click(screen.getByLabelText('Account menu'))
    await userEvent.setup().click(screen.getByRole('button', { name: 'Sign out' }))
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain('Could not sign out'),
    )
    expect((screen.getByRole('button', { name: 'Sign out' }) as HTMLButtonElement).disabled).toBe(
      false,
    )
  })
})
