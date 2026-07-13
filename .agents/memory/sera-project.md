---
name: SABA project setup (formerly SERA)
description: Key decisions and gotchas for the SABA (formerly SERA) Ethiopian creator economy platform
---

# SABA platform — project knowledge

Rebranded from "SERA" to "SABA" (user-facing only) at the owner's request.

## Stack
- pnpm monorepo; artifacts: `artifacts/sera` (web, branded SABA), `artifacts/api-server` (API), `artifacts/mockup-sandbox` (canvas)
- Shared libs: `lib/db` (Drizzle+PostgreSQL), `lib/api-spec` (OpenAPI), `lib/api-client-react` (Orval-generated hooks)

## Non-obvious gotchas
- **Express 5 params are typed `string | string[]`** (path-to-regexp v7 repeat-group support), so any `req.params.x` passed straight into a Drizzle `eq()`/insert fails typecheck across the whole route layer. Fix at the call site: `String(req.params.x)` or `req.params as { x: string }` — don't fight it with global type overrides.
- Orval **query** hooks technically require `queryKey` in the `{ query: { enabled } }` options bag per their TS types, but work fine at runtime without it. Cast the options object `as any` rather than trying to satisfy the type.
- `lib/db` ships `.d.ts` files as TS project-reference build output (`emitDeclarationOnly`), not derived live from source. After adding/changing exports in `lib/db/src/schema/*`, run `npx tsc --build lib/db` before typechecking dependent packages, or new exports appear missing.
- In `artifacts/sera/src/index.css`, external font `@import url(...)` must precede `@import 'tailwindcss'` — otherwise Tailwind v4's expansion pushes it later in the output and PostCSS rejects it ("@import must precede all other statements").

## Rebrand decision (SERA → SABA)
- Renamed all **user-facing** text (UI copy, bot messages, cookie name, localStorage token key, payment-reference prefix, JWT dev-secret string, OpenAPI description, artifact title) to "SABA".
- Deliberately left internal technical identifiers unchanged: artifact directory (`artifacts/sera`), package name (`@workspace/sera`), workflow names. Renaming these risks breaking artifact registration for no user-visible benefit.
- **Why:** the user only cares about what they and their users see; touching directory/package/workflow names is high-risk, high-effort, and orthogonal to the rebrand ask.

## Admin & payments architecture
- Admin role is granted automatically via `ADMIN_TELEGRAM_IDS` (comma-separated numeric Telegram IDs), checked on both web Telegram login and bot registration/re-entry — not a manually-assigned DB flag.
- Admins are blocked from the buyer/creator route surface by middleware (checked after auth, before mounting user routers) — admins only get the `/admin/*` surface.
- All mutating admin actions write to an `audit_logs` table (`lib/db/src/schema/audit.ts`) — this table and the admin-blocking middleware were added to fulfill a pre-existing code comment in `admin.ts` that referenced functionality which didn't actually exist yet.
- Payment proof screenshots are forwarded (not just stored as a bare Telegram file_id string) to a private channel set via `TELEGRAM_STORAGE_CHANNEL_ID`, which doubles as the SMS-matching intake channel: admins forward bank/mobile-money SMS text there, the bot parses amount/reference/txn ID and matches against pending orders, populating existing (previously unused) `sms_*`/`match_score` columns on `orders`.
