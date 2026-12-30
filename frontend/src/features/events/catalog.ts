export type EventCategory = 'Music' | 'Food' | 'Arts' | 'Sports' | 'Technology' | 'Workshops'

export type Event = {
  id: string
  title: string
  category: string
  city: string
  venue: string
  date: string
  time: string
  price: number
  image?: string
  organizer: string
  description: string
  highlights: string[]
}

export const categories: EventCategory[] = [
  'Music',
  'Food',
  'Arts',
  'Sports',
  'Technology',
  'Workshops',
]

export const formatPrice = (price: number) => `₹${price.toLocaleString('en-IN')}`
export const eventDate = (date: string) =>
  new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(date.includes('T') ? date : `${date}T12:00:00+05:30`))
