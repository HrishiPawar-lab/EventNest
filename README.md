# EventNest

EventNest is an event discovery and ticketing platform with a React frontend and Express backend.

## Requirements

- Node.js 20.19 or newer and npm
- A MongoDB connection for running the backend
- Clerk keys and a verified account for protected organizer routes

## Run locally

In one terminal:

```sh
cd backend
npm ci
cp .env.example .env
# Set MONGODB_URI, Clerk API keys, and CLERK_WEBHOOK_SIGNING_SECRET in .env.
npm run dev
```

In another terminal:

```sh
cd frontend
npm ci
# Set VITE_CLERK_PUBLISHABLE_KEY in frontend/.env.local.
npm run dev
```

The frontend loads public events from the API and offers protected attendee and organizer flows. Organizers can manage their own venues and events through `/organizer/venues` and `/organizer/events`. Venue creation requires a selected map pin, an active verified account, and the organizer role. The backend also provides reservation, payment, ticket, and check-in routes; external services must be configured before those flows can be verified end to end. API contracts and setup details are in [backend/README.md](backend/README.md) and [docs/api](docs/api).

Demo event data is not loaded automatically. `npm run seed:demo` from `backend/` prints a dry-run plan; applying the seed requires an explicitly selected organizer account and additional options documented in [backend/README.md](backend/README.md). Do not use demo listings as production inventory.

## Checks

Run `npm test`, `npm run lint`, and `npm run format:check` in both folders; run `npm run build` in `frontend/`. Use `npm run format` in either folder to apply Prettier formatting. The reservation integration test additionally needs a dedicated test MongoDB replica set; see [backend/README.md](backend/README.md).

The product rules and agreed technology stack are in [AGENTS.md](AGENTS.md). The [database design](docs/architecture/database-design.md) specifies the eight collections, and the [architecture notes](.agents/architecture/project.md) track open design decisions.
