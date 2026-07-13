# SABA — Ethiopian Creator Platform

A marketplace where Ethiopian creators sell digital products, services, and exclusive content, and buyers discover and purchase them.

## Run & Operate

All three services start automatically via configured workflows (no manual start needed):
- `artifacts/sera: web` — frontend at `/`
- `artifacts/api-server: API Server` — backend at `/api`
- `artifacts/mockup-sandbox: Component Preview Server` — canvas design sandbox at `/__mockup`

Useful commands:
- `pnpm --filter @workspace/api-server run dev` — run the API server standalone
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string (already provisioned)
- Optional env: `VITE_TELEGRAM_BOT_USERNAME` — enables the real Telegram login widget; without it, Login page falls back to a dev-mode login button. `SESSION_SECRET` is used to sign JWTs if set, otherwise a dev default is used.
- `TELEGRAM_BOT_TOKEN` — enables the Telegram bot (registration, browsing, payments, admin alerts); without it the bot stays disabled and the API still runs.
- `ADMIN_TELEGRAM_IDS` — comma-separated numeric Telegram user IDs auto-promoted to the `admin` role on web login or bot registration.
- `TELEGRAM_STORAGE_CHANNEL_ID` — numeric chat ID of a private channel where the bot is an admin; used to archive payment-proof screenshots and to receive forwarded bank/mobile-money SMS text for automatic payment matching.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

_Populate as you build — short repo map plus pointers to the source-of-truth file for DB schema, API contracts, theme files, etc._

## Architecture decisions

_Populate as you build — non-obvious choices a reader couldn't infer from the code (3-5 bullets)._

## Product

A Telegram-native marketplace ("SABA") for Ethiopian creators: buyers browse/purchase products, services, and subscriptions via web or the Telegram bot; creators list items, get paid manually (Telebirr/CBE), and manage a wallet. Admins are ordinary users promoted via `ADMIN_TELEGRAM_IDS` and get a dedicated admin dashboard (blocked from the buyer/creator UI) to manage verification, payments, withdrawals, moderation, and bans, with every admin action written to an audit log. Payment proof screenshots are archived to a private Telegram channel, and bank/mobile-money SMS notifications forwarded into that channel are parsed and auto-matched to pending orders by amount/reference, notifying admins with a confidence score.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- The artifact directory (`artifacts/sera`), package name (`@workspace/sera`), and workflow names are intentionally left as `sera` even though the product is branded "SABA" everywhere user-facing — renaming them risks breaking artifact registration. Don't "fix" this mismatch without deliberate re-registration.
- After changing `lib/db/src/schema/*`, run `npx tsc --build lib/db` (or `pnpm run typecheck:libs`) before typechecking `api-server` — its `.d.ts` files are project-reference build output, not live source, so new exports won't be visible until rebuilt.
- CSS `@import url(...)` for external fonts in `artifacts/sera/src/index.css` must come *before* `@import 'tailwindcss'` — Tailwind v4's own expansion otherwise pushes the font import past other rules and PostCSS rejects it.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
