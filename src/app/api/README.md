# Faro — API Routes (`src/app/api/`)

> API routes for external integrations, cron jobs, and native app auth.

## Routes

| Route                           | Method | Auth                    | Purpose                                                    |
| ------------------------------- | ------ | ----------------------- | ---------------------------------------------------------- |
| `api/auth/desktop-token`        | POST   | Clerk                   | Creates an encrypted, PKCE-bound Tauri handoff code        |
| `api/auth/desktop-token/redeem` | POST   | Handoff code + verifier | Exchanges a valid desktop code for a one-time Clerk ticket |
| `api/auth/native-google`        | POST   | Google SDK              | Native Google Sign-In for mobile apps                      |
| `api/cron/ingest-feed`          | GET    | CRON_SECRET             | Daily AI content generation for the Knowledge Feed         |
| `api/cron/league-reset`         | GET    | CRON_SECRET             | Weekly league ranking reset                                |
| `api/crypto/keys`               | POST   | Clerk + User            | E2EE key exchange for encrypted chat                       |
| `api/practice/survival`         | GET    | Clerk                   | Fetches survival mode challenge data                       |
| `api/webhooks/stripe`           | POST   | Stripe Webhook          | Subscription payment events                                |
| `api/sentry-example-api`        | GET    | Public                  | Sentry test endpoint                                       |

## Security

- **Cron routes** are protected by `CRON_SECRET` (injected by Vercel, validated by middleware)
- **Webhooks** verify Stripe signatures via `stripe.webhooks.constructEvent()`
- **Auth routes** use Clerk sessions, PKCE-bound desktop handoffs, or platform-specific SDKs
- **No CORS configuration needed** — these are not consumed by external clients
