# Storehub

A full-stack, multi-tenant online store builder for small Indian sellers — the people who sell on Instagram and WhatsApp. A merchant signs up, names a store, adds products from their phone, and shares one link. Buyers order with UPI, Razorpay or cash on delivery; the merchant manages orders, customers, coupons and analytics from a dashboard.

Built with Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Prisma 6 · PostgreSQL 16.

---

## Quick start

Requirements: Node 20+ (22 recommended), Docker (for Postgres).

```bash
cp .env.example .env          # then set APP_SECRET to 32+ random characters
npm install
npm run db:up                 # Postgres on localhost:5434
npm run db:deploy             # apply migrations
npm run db:seed               # demo store + admin (optional)
npm run dev                   # http://localhost:3000
```

### Demo accounts (created by `npm run db:seed`, local use only)

| Role | Email | Password | Where |
|---|---|---|---|
| Merchant | `demo@storehub.local` | `Demo@12345` | `/dashboard` |
| Platform admin | `admin@storehub.local` | `Admin@12345` | `/admin` |

The demo storefront is at `/s/demo-threads`. Re-running the seed resets the demo data. These passwords exist only when the seed runs against a local database; against any other database no admin is created and the demo login is disabled.

### Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` / `npm start` | Production build / serve |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Unit tests (`node:test`) for pricing, coupon and shipping rules |
| `npm run db:migrate` | Create a new migration after editing `prisma/schema.prisma` |
| `npm run db:deploy` | Apply migrations (use in CI / production) |
| `npm run db:reset` | Drop everything, recreate, reseed (dev only) |

---

## Features

**Merchant dashboard** (`/dashboard`)
- Home: today's sales, pending orders, setup checklist, store link with copy/share
- Products: photos (reorder, set cover), variants with per-variant stock, MRP/compare-at, cost price, weight, categories, featured flag, draft/active, quick stock & price edits, CSV bulk import, low-stock filter, AI-written descriptions
- Orders: status pipeline (New → Confirmed → Packing → Shipped → Delivered / Cancelled), payment confirmation for UPI, tracking numbers, one-tap WhatsApp to the buyer, printable invoices and 4-up shipping labels, cancellation restocks inventory
- Customers: auto-built from orders, lifetime value, order history, CSV export
- Abandoned carts with WhatsApp recovery links that restore the cart
- Coupons (percent / flat, minimum order, cap, usage limit, schedule)
- Analytics: revenue, orders, AOV, visitors, conversion funnel, traffic sources (Instagram, WhatsApp, Facebook, Google, direct), top products and buyers
- Storefront: colours, fonts, logo, banners, announcement bar, about, SEO, policies
- Payments: UPI (QR + deep link), Razorpay (per-store keys, encrypted at rest), COD
- Shipping: free, flat, or weight slabs, free-shipping threshold, ship-from address
- Plans & billing, in-app notifications, support tickets, account settings

**Storefront** (`/s/<slug>` or `<slug>.<ROOT_DOMAIN>`)
- Home with banners, categories, search and sort; product pages with gallery and variant picker
- Persistent cart, live server-side quote (coupon, shipping), guest checkout
- Order page with UPI QR / Razorpay / COD instructions and live status; order tracking by phone + order number
- Policy pages, WhatsApp chat button, Open Graph metadata, sitemap and robots

**Platform admin** (`/admin`) — store list with plan/status controls (suspend, change plan), platform GMV and signups, support inbox with replies.

**Free seller tools** (`/tools`) — profit margin, GST, discount and shipping calculators.

---

## Architecture

```
src/
  app/
    (marketing)/        landing, pricing, tools
    (auth)/             login, signup, forgot/reset password
    onboarding/         3-step store setup
    dashboard/          merchant app (server components + small client islands)
    admin/              platform admin
    s/[slug]/           public storefront
    api/                JSON route handlers (see below)
    uploads/[...path]   serves uploaded images
  components/           ui kit, dashboard/, store/, marketing/
  lib/                  domain logic — auth, checkout, pricing, analytics, payments, storage
  middleware.ts         subdomain → /s/<slug> rewrite, auth gate for /dashboard /admin /onboarding
prisma/
  schema.prisma         data model
  migrations/           SQL migrations
  seed.ts               demo data
tests/                  unit tests
```

### Key decisions

- **Money is integer paise** everywhere (DB, API, calculations). Only `formatINR` turns it into rupees.
- **The server is the source of truth for prices.** The cart sends product IDs and quantities; `lib/checkout.ts` re-quotes from the database. Order placement runs in a `Serializable` transaction that reserves stock with conditional decrements (`stock >= qty`), increments coupon usage and checks its cap, assigns the next per-store order number and enforces the plan's monthly order limit. Oversells and double-redeemed coupons fail cleanly instead of racing.
- **Sessions, not JWTs.** Login sets an `httpOnly`, `SameSite=Lax`, `Secure` (in production) cookie holding a random token; only its SHA-256 is stored. Logout and password reset revoke sessions server-side. Passwords use bcrypt (cost 12).
- **CSRF:** every mutating API request must come from the app's own origin (or a store subdomain of `ROOT_DOMAIN`); see `lib/api.ts`.
- **Rate limits** on login, signup, password reset, checkout, tracking and AI (`lib/rate-limit.ts`, in-memory — swap for Redis when running more than one instance).
- **Plan limits are enforced on the server** (`lib/plans.ts`), not just hidden in the UI.
- **Uploads** are sniffed by magic bytes (JPEG/PNG/WebP/GIF only), capped at 4 MB (under Vercel's request limit) and stored in Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set, otherwise under `UPLOAD_DIR/<storeId>/`. `lib/storage.ts` is the single seam for other object stores (S3/R2).
- **Gateway secrets** (Razorpay key secret, webhook secret) are encrypted with AES-256-GCM using a key derived from `APP_SECRET`. Rotating `APP_SECRET` means merchants must re-enter them.

### API overview

All responses are JSON: `{ ...data }` on success, `{ error, fields? }` with a 4xx/5xx status on failure.

| Area | Routes |
|---|---|
| Auth | `POST /api/auth/{signup,login,logout,forgot,reset}` |
| Account | `PATCH/DELETE /api/account` |
| Store | `POST/PATCH /api/stores`, `GET /api/stores/check-slug` |
| Catalogue | `/api/products`, `/api/products/:id`, `POST /api/products/import`, `/api/categories[/:id]`, `POST /api/uploads` |
| Orders | `GET /api/orders`, `PATCH /api/orders/:id`, `GET /api/customers/export` |
| Marketing | `/api/coupons[/:id]`, `/api/banners[/:id]`, `POST /api/carts/:id/nudge` |
| Settings | `PATCH /api/settings/{payments,shipping,billing}` |
| Misc | `/api/notifications`, `/api/support[/:id]`, `POST /api/ai/describe`, `PATCH /api/admin/stores/:id` |
| Public (storefront) | `POST /api/public/:slug/{events,quote,cart,checkout,track}`, `POST /api/public/orders/:token/pay` |
| Webhooks | `POST /api/webhooks/razorpay/:storeId` |

---

## Environment variables

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `APP_SECRET` | yes | 32+ random characters (`openssl rand -base64 48`). Encrypts stored gateway secrets |
| `APP_URL` | yes | Public base URL, no trailing slash. Used in emails, share links, sitemap |
| `ROOT_DOMAIN` | yes | Host that store subdomains hang off, e.g. `storehub.in` → `mystore.storehub.in` |
| `UPLOAD_DIR` | no | Where images are written when Blob isn't configured (default `./storage/uploads`). Must be persistent |
| `BLOB_READ_WRITE_TOKEN` | on Vercel | Vercel Blob token; set automatically when a Blob store is connected to the project |
| `SMTP_URL`, `MAIL_FROM` | no | e.g. `smtps://user:pass@smtp.example.com:465`. Without it, emails are logged to the console |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | no | WhatsApp Cloud API for new-order alerts to merchants. Without it, alerts are in-app only |
| `ANTHROPIC_API_KEY` | no | Enables "Write with AI" product descriptions (Claude). Without it the button is hidden |

---

## Payments

- **UPI** — the merchant enters their UPI ID. Buyers get a QR code and a `upi://` deep link for the exact amount, pay in any UPI app, then submit the UTR/reference. The order shows *Awaiting confirmation* until the merchant checks their bank app and taps **Mark paid**. No gateway, no fees.
- **Razorpay** — the merchant enters their Key ID and Key Secret in *Payments*. Checkout opens Razorpay; the payment signature is verified on the server before the order is marked paid. As a backup for buyers who close the tab, add a webhook in the Razorpay dashboard:
  - URL: `<APP_URL>/api/webhooks/razorpay/<storeId>` (shown on the Payments page)
  - Events: `payment.captured`, `payment.failed`
  - Secret: paste the same value into *Webhook secret* on the Payments page
- **Cash on delivery** — toggle on/off; COD orders are marked paid when delivered.

### Subscription billing (simulated)

Changing plans in *Settings → Billing* applies the plan immediately and records an invoice, without charging. This is deliberate: `src/app/api/settings/billing/route.ts` is the seam where a real subscription provider (Razorpay Subscriptions, Stripe) should create the checkout and only apply the plan from its verified webhook.

---

## Deploying

### Vercel

1. Import the repo in Vercel (framework: Next.js).
2. Add a Postgres database from the Vercel Marketplace (Neon) and a Blob store, both connected to the project. This sets `DATABASE_URL`, `DATABASE_URL_UNPOOLED` and `BLOB_READ_WRITE_TOKEN`.
3. Set `APP_SECRET` (32+ random characters), `APP_URL` (your `https://…vercel.app` URL) and `ROOT_DOMAIN` (the same host, without `https://`).
4. Deploy. The `vercel-build` script runs `prisma migrate deploy` before `next build`.
5. Optional demo data: `vercel env pull .env.production.local`, then run `npx dotenv -e .env.production.local -- npm run db:seed`. Against a non-local database the seed creates **no admin** and gives the demo merchant a random password, so the demo store is browse-only.

Stores are served at `/s/<slug>`; subdomain stores need a custom domain with a wildcard record.

### Docker

```bash
export APP_SECRET="$(openssl rand -base64 48)"
docker compose --profile full up -d --build
```

The image uses Next.js standalone output, runs as a non-root user, applies migrations on start (`prisma migrate deploy`) and keeps uploads in the `/data/uploads` volume.

### Any Node host

```bash
npm ci && npm run build
npm run db:deploy
npm start
```

### Production checklist

- Put it behind HTTPS; set `APP_URL` to the `https://` URL.
- For store subdomains, point a wildcard DNS record (`*.storehub.example`) at the app and set `ROOT_DOMAIN`.
- Use a managed Postgres with backups; keep `UPLOAD_DIR` on persistent storage (or move `lib/storage.ts` to S3/R2 and serve from a CDN).
- Running more than one instance? Move the rate limiter to Redis and uploads to object storage.
- Configure SMTP so password resets reach users.
- Create your own admin: sign up normally, then `UPDATE "User" SET role = 'ADMIN' WHERE email = '...';`

---

## Testing

```bash
npm test          # pricing / coupon / shipping unit tests
npm run typecheck
npm run build
```
