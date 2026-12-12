import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentType } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { EmailVerificationPage } from './EmailVerificationPage'

const clerkState = vi.hoisted((): { user: unknown } => ({ user: null }))
vi.mock('@clerk/react', () => ({
  useUser: () => ({ user: clerkState.user }),
  useReverification: (callback: (value: string) => Promise<unknown>) => callback,
}))

function renderPage(Page: ComponentType) {
  return render(
    <MemoryRouter>
      <Page />
    </MemoryRouter>,
  )
}

describe('Clerk contact verification', () => {
  beforeEach(() => {
    clerkState.user = null
  })
  afterEach(cleanup)

  it('collects an email, sends a code, verifies it, and makes it primary', async () => {
    const person = userEvent.setup()
    const email = {
      id: 'email_1',
      emailAddress: 'ada@example.com',
      prepareVerification: vi.fn().mockResolvedValue(undefined),
      attemptVerification: vi.fn().mockResolvedValue({ verification: { status: 'verified' } }),
    }
    const user = {
      emailAddresses: [],
      primaryEmailAddress: null,
      primaryEmailAddressId: null,
      createEmailAddress: vi.fn().mockResolvedValue(email),
      update: vi.fn().mockResolvedValue(undefined),
      reload: vi.fn().mockResolvedValue(undefined),
    }
    clerkState.user = user
    renderPage(EmailVerificationPage)

    await person.type(screen.getByLabelText('Email address'), 'ada@example.com')
    await person.click(screen.getByRole('button', { name: 'Send verification code' }))
    await waitFor(() =>
      expect(user.createEmailAddress).toHaveBeenCalledWith({ email: 'ada@example.com' }),
    )
    expect(email.prepareVerification).toHaveBeenCalledWith({ strategy: 'email_code' })

    await person.type(screen.getByLabelText('Verification code'), '123456')
    await person.click(screen.getByRole('button', { name: 'Verify and continue' }))
    await waitFor(() => expect(email.attemptVerification).toHaveBeenCalledWith({ code: '123456' }))
    expect(user.update).toHaveBeenCalledWith({ primaryEmailAddressId: 'email_1' })
    expect(user.reload).toHaveBeenCalled()
  })
})
