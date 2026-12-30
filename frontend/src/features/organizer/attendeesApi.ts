import { useUser } from '@clerk/react'
import { useQuery } from '@tanstack/react-query'
import { usePrivateApiPage } from '../../lib/api'
import { organizerKeys } from './api'

export type GuestEntry = {
  _id: string
  ticketNumber: string
  status: 'valid' | 'used' | 'cancelled' | 'refunded'
  usedAt?: string | null
  userId: { name?: string } | null
}

export function useGuestEntries(eventId: string, page: number) {
  const api = usePrivateApiPage()
  const { user } = useUser()
  return useQuery({
    queryKey: organizerKeys.attendees(user?.id ?? '', eventId, page),
    queryFn: ({ signal }) =>
      api<GuestEntry>(
        `/api/organizer/events/${encodeURIComponent(eventId)}/attendees?page=${page}&limit=20`,
        signal,
      ),
    enabled: Boolean(user?.id && eventId),
    retry: false,
    staleTime: 30_000,
  })
}
