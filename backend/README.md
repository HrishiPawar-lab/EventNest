# EventNest backend

Node.js and Express API scaffold. MongoDB is required at startup; the server begins listening only after Mongoose connects. Use a MongoDB server supported by the installed Mongoose version.

1. Copy `.env.example` to `.env` and set `MONGODB_URI` for your MongoDB instance. Set `CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` from the [Clerk Dashboard API keys](https://dashboard.clerk.com/). Set `CLERK_WEBHOOK_SIGNING_SECRET` to the signing secret for the webhook endpoint. To configure Cloudinary, set all three `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` values from the [Cloudinary console](https://cloudinary.com/documentation/node_integration). To prepare Razorpay, set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and a stable `TICKET_QR_SECRET` of at least 32 characters together. Keep secrets on the backend only.
2. Run `npm install`.
3. Run `npm run dev` for local development, or `npm start` for a normal process.

Purchase confirmation email uses Nodemailer over [SendGrid SMTP](https://www.twilio.com/docs/sendgrid/for-developers/sending-email/integrating-with-the-smtp-api). Configure `SENDGRID_API_KEY` and a verified sender address in `SENDGRID_FROM_EMAIL` together. The backend queues one confirmation on the successful payment and ticket-issuance transaction, then a MongoDB-backed worker sends it to the purchaser's verified email. Delivery failures retry without changing payment or ticket state. The worker does not process historical purchases that predate this change. Without both SendGrid settings, purchases still work but email delivery is inactive. Live delivery and sender verification must be checked in the configured environment. A process crash after SMTP accepts a message but before the sent state is stored can cause a duplicate email on retry.

Redis caching is optional. Set `REDIS_URL` to a `redis://` or `rediss://` connection URL to cache the three public event GET routes: `/api/events`, `/api/events/nearby`, and `/api/events/:eventId`. Each successful response is cached for 20 seconds using a key based on the route and validated inputs. Successful event, venue, and event-cover writes advance the cache version so subsequent reads return fresh data. Cache misses, Redis outages, and an absent `REDIS_URL` use the database. A configured but unreachable Redis server no longer prevents API startup; Redis errors do not expose connection credentials. Sensitive authenticated reads, payment state, ticket QR credentials, check-in, webhooks, and writes are never cached. A missed invalidation during an outage can leave a public response stale until its 20-second TTL expires. Redis 6.2 or newer is required for BullMQ. BullMQ and ioredis are installed, but there are no BullMQ queues or processors yet. The existing MongoDB reservation expiry worker continues to run as before. Keep Redis credentials in the backend environment only.

`GET /health` returns `{ "status": "ok" }` once the server is running. The eight v1 Mongoose models are in `src/models/`. API contracts are in `../docs/api/`. Run `npm test` for the built-in Node.js tests, `npm run lint` for ESLint, and `npm run format:check` for Prettier. Use `npm run format` to apply formatting. Model and service tests use mocks and schema validation. The reservation integration test runs only when `EVENTNEST_TEST_MONGODB_URI` points to a dedicated replica-set database whose name ends in `_test`; it creates and removes a unique child database. The installed local MongoDB 4.0 server is below Mongoose 9's supported server versions and is unsuitable for this test. Razorpay checkout and webhook routes are enabled when all required payment variables are configured; live payment behavior still requires end-to-end verification.

Configure a public Clerk webhook endpoint at `POST /api/webhooks/clerk` and subscribe it to `user.created`, `user.updated`, and `user.deleted`. The route verifies Clerk's signature against the raw request body before processing. Create and update events fetch the current user from Clerk, then upsert the local `User` when a valid primary email is available. Phone data from Clerk is ignored. Missing email does not create a local user and clears email verification on an existing user. Delete events mark existing local accounts `deactivated`. Existing roles and account status are preserved by profile updates.

The health, Clerk webhook, and public event discovery routes are accessible without a local account. Clerk session middleware runs before protected product routes. Those routes use `requireEventNestUser` from `src/middleware/requireEventNestUser.js`: it resolves the verified Clerk user ID to a local `User` and requires an active account with verified email. `src/middleware/authorization.js` exports `requireRole('attendee' | 'organizer')`, `requireVenueOwner`, and `requireEventOwner`. The owner guards require the organizer role, read `venueId` or `eventId` from route parameters, and compare the resource's `organizerId` to the authenticated local user's `_id`. They return 401 without an authenticated local user, 403 for insufficient roles or foreign ownership, 400 for malformed IDs, and 404 for missing resources. Product route contracts and their current limitations are documented in `../docs/api/`.

Webhook tests use a mocked Clerk lookup and an in-memory model; authentication tests use mocked Clerk auth state and local user lookup. Live Clerk token verification and webhook delivery have not been verified by these tests.

## Restore the original demo catalog

`npm run seed:demo` prints a dry-run plan for the eight presentation events from the original frontend catalog and their eight venues. Applying the seed requires an existing active Clerk-synced user with a verified email. The script verifies that identity with Clerk and preserves the approved `users` → `venues` → `events` ownership relationship. It never creates fake Clerk users, tickets, reservations, payments, QR credentials, or wishlists.

The original cards did not include street addresses, coordinates, capacities, or end times. The seed supplies clearly labeled approximate city-center coordinates, demo capacities, and three-hour end times. Event descriptions identify them as demo listings and retain the original fictional presenter names; the actual organizer is the selected real account. The original local event photos are uploaded to Cloudinary through the existing media service. The seed does not overwrite existing seeded venues, events, images, or organizer edits, and stable IDs make reruns safe.

After the project owner chooses the organizer account and approves these demo values, run from `backend`:

```powershell
npm run seed:demo -- --organizer-email owner@example.com --demo-locations --apply
```

Add `--grant-organizer-role` only when the owner has approved adding that role to this account. Add `--publish` to show the events in public discovery; the script permits this only when `RAZORPAY_KEY_ID` uses Razorpay test mode and every event is still in the future. Drafts are the default. Publishing uses the existing event service and happens only after all eight images are uploaded. `MONGODB_URI`, Clerk keys, and all three Cloudinary variables must be configured. The script prints counts, never secrets or contact details.

Cloudinary configuration lives in `src/config/cloudinary.js`. When all three Cloudinary variables are present, startup configures the Node SDK for secure delivery without making a network request. Leaving all three unset keeps the integration dormant; a partial set fails startup with a safe variable-name error. `CLOUDINARY_URL` is not used by this setup. Event and Venue documents may store one optional cover image as paired `imageUrl` and `imagePublicId` fields. Authenticated organizer upload routes persist only trusted Cloudinary results and use a conditional update to prevent concurrent cover replacements from overwriting each other. Old-asset cleanup after replacement is best effort. Cover removal is deferred until a recoverable cross-service deletion policy is defined.

## Remove stored user phone data

The new user schema no longer writes `phoneNumber` or `verification.phoneVerified`. Existing MongoDB documents and the old phone index remain until migrated. Back up `users`, pause application writes and Clerk webhook processing, and confirm `MONGODB_URI` points to the intended database. Keep webhook deliveries retryable during the pause.

From `backend`, run:

```powershell
npm run migrate:backup-users
npm run migrate:remove-user-phone -- --dry-run
npm run migrate:remove-user-phone -- --apply
```

The backup command writes a compressed archive to the local EventNest backups directory and prints its path; it requires `mongodump`. The dry run reports affected documents and phone index names without changing data. Review the backup and reported indexes before applying. The apply command unsets both fields, drops simple `{ phoneNumber: 1 }` indexes, and verifies no documents retain either field. It stops for manual review if it finds a compound or nonstandard phone index. The command is safe to repeat. Deploy the updated backend and frontend before resuming writes and webhooks, then verify a Clerk profile update does not restore either field. The database configured in this workspace was migrated on 2026-12-12: three user documents were cleaned and the partial phone index was dropped. Repeat the migration for each other deployment database.

## Deploy on Render

Create a Node web service with root directory `backend`, build command `npm ci`, and start command `npm start`. The backend runs directly with Node.js and has no build script. Leave `PORT` unset so Render supplies it. Set `MONGODB_URI`, `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, and `CLERK_WEBHOOK_SIGNING_SECRET` in the service environment. Set the three `CLOUDINARY_*` variables together when media support is needed. Set `REDIS_URL` only when Redis is provisioned; the API serves uncached responses if it cannot connect. Use an Atlas connection string for `MONGODB_URI`, not the local address from `.env.example`. Do not commit these values.

The API connects to MongoDB before listening. In Atlas Network Access, allow the service's [Render outbound IP ranges](https://render.com/docs/outbound-ip-addresses) and verify the Atlas database user credentials. Once deployed, check `GET /health`. Startup logs identify missing configuration, MongoDB URI and authentication errors, connection failures, and port conflicts without printing connection strings or secrets. A generic startup error requires further investigation; the actual Render deploy logs and service settings are needed to determine its cause.
