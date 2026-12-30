# EventNest frontend

React, TypeScript, Vite, Tailwind CSS, TanStack Query, and Clerk power the EventNest interface. Public discovery, attendee booking, tickets, wishlist, QR check-in, and organizer event and venue management use the backend API.

## Local setup

1. Copy `.env.example` to `.env.local`.
2. Set `VITE_CLERK_PUBLISHABLE_KEY` and `VITE_API_BASE_URL` to the Clerk publishable key and backend origin. Never put a secret in a `VITE_` variable.
3. Run `npm ci` and `npm run dev`.

The Clerk instance must enable email/password sign-in, Google OAuth, and email verification. Disable phone collection in Clerk's sign-up settings. If Clerk Organizations are enabled, keep membership optional and disable automatic first-organization creation. EventNest requires a verified primary email and does not collect a phone number.

## Routes and data

`src/app/router.tsx` composes the routes. `src/features/` groups auth, events, booking, tickets, wishlist, profile, and organizer code. `SiteShell.tsx` provides attendee navigation; `OrganizerShell.tsx` provides organizer navigation. API calls use the configured backend origin, and authenticated calls attach a fresh Clerk session token. The backend enforces roles and ownership.

- Public: `/`, `/explore`, `/search`, `/events/:eventId`, `/booking/review/:eventId`. Event lists and details show published events from the API.
- Clerk and account: `/sign-in`, `/sign-up`, `/verify-email`, `/profile`, `/settings`. Old `/verify-phone` links redirect to the account.
- Protected attendee: `/checkout/:eventId`, `/booking/confirmation/:eventId`, `/tickets`, `/tickets/:ticketId`, `/wishlist`. Checkout creates a reservation and Razorpay order; ticket issuance and QR status come from backend verification.
- Live organizer events: `/organizer/events`, `/organizer/events/new`, `/organizer/events/:eventId`, `/organizer/events/:eventId/edit`. These use the organizer and venue APIs. Creation saves a draft at an owned venue; draft edits, cover uploads, publishing, and eligible cancellation call the backend. Published events cannot be edited under the current backend policy. Cancellation is not permanent deletion.
- Organizer reporting: `/organizer` shows live venue, event, sold-ticket, and payment counts. Event details show live ticket and reservation metrics and link to `/organizer/events/:eventId/attendees`, a paginated list with one row per issued ticket. Group tickets show their purchaser, since v1 does not assign separate attendee owners. Revenue is not displayed while the payment amount display unit remains unspecified.
- Live organizer overview, venues, and check-in: `/organizer`, `/organizer/venues`, `/organizer/venues/new`, and `/organizer/check-in`. Venue creation uses a map pin or an explicit fresh, high-accuracy current-location request; organizers can zoom in and drag the pin to the venue entrance without typing coordinates. The browser's reported location accuracy is shown so organizers can check the result. Check-in accepts a phone camera, keyboard QR reader, or pasted credential; all three validate through the backend. Camera scanning uses `@yudiel/react-qr-scanner` because its current release supports the app's React 19 version. Camera access requires HTTPS or localhost and browser permission. Legacy `/organizer/preview/*` URLs redirect to live organizer pages, so sample venue and event cards are not shown as saved records.

Organizer management routes check access through the protected organizer API before rendering. An authenticated attendee is sent to `/become-organizer` to complete the existing onboarding; a service error shows a retry option. The backend still enforces the organizer role and ownership for every protected action. Under the current v1 policy, any active user with a verified email can activate their own organizer role.

Guests can browse and select ticket quantity. The event ID and quantity survive the Clerk sign-in redirect. The home page requests browser location and displays upcoming published events within 100 km using venue coordinates. Denying browser location leaves ordinary event discovery available. EventNest does not add attendee coordinates to the user profile. The live organizer event form can select from the first 100 owned venues returned by the venue API.

Venue map tiles come from OpenStreetMap with visible attribution. Tile service availability and usage terms should be reviewed before a larger production rollout.

## Verification and limitations

Run `npm test`, `npm run lint`, `npm run format:check`, and `npm run build`. Component tests mock Clerk and API responses; they do not prove live OAuth, email delivery, Razorpay checkout, Cloudinary upload, or production database connectivity. See `docs/api/` for backend contracts. The public organizer profile URL currently redirects to event discovery because the API has no public organizer profile endpoint.
