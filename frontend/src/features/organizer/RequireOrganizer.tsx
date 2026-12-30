import { Navigate, Outlet } from 'react-router-dom'
import { Button } from '../../components/ui/button'
import { LoadingScreen } from '../auth/LoadingScreen'
import { ApiRequestError } from '../../lib/api'
import { useOrganizerAccess } from './api'

export function RequireOrganizer() {
  const access = useOrganizerAccess()

  if (access.isPending) return <LoadingScreen message="Checking organizer access..." />
  if (access.isError) {
    if (access.error instanceof ApiRequestError && access.error.status === 403)
      return <Navigate to="/become-organizer" replace />

    return (
      <main className="flex min-h-screen items-center justify-center bg-paper px-5 text-ink">
        <div role="alert" className="max-w-md rounded-xl border border-stone-200 bg-white p-8">
          <h1 className="text-xl font-semibold">Could not verify organizer access</h1>
          <p className="mt-2 text-sm text-stone-600">Check your connection and try again.</p>
          <Button className="mt-4" type="button" onClick={() => void access.refetch()}>
            Try again
          </Button>
        </div>
      </main>
    )
  }

  return <Outlet />
}
