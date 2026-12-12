import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { clerkErrorMessage } from './clerkErrors'

const emailSchema = z.object({ contact: z.email('Enter a valid email address') })
type ContactValues = z.infer<typeof emailSchema>

export function ContactCollectionForm({
  onSubmit,
}: {
  onSubmit: (contact: string) => Promise<void>
}) {
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({ resolver: zodResolver(emailSchema) })

  async function submit(values: ContactValues) {
    setError('')
    try {
      await onSubmit(values.contact)
    } catch (cause) {
      setError(clerkErrorMessage(cause))
    }
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
      <div className="space-y-2">
        <label htmlFor="email-contact" className="text-sm font-medium text-slate-800">
          Email address
        </label>
        <Input
          id="email-contact"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          aria-invalid={Boolean(errors.contact)}
          aria-describedby={errors.contact ? 'email-error' : undefined}
          {...register('contact')}
        />
        {errors.contact && (
          <p id="email-error" className="text-sm text-red-700">
            {errors.contact.message}
          </p>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? 'Sending code...' : 'Send verification code'}
      </Button>
    </form>
  )
}
