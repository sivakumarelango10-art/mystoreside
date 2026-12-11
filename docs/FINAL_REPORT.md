# Storehub: master prompt delivery report

December 2026. This covers the work done against the "Ultimate master prompt" and the Phase 2 and 3 roadmap. It says what shipped, how it was checked, what it costs to run, and what is still missing. Nothing here should be read as "production-ready" beyond what the checks below actually covered.

The build followed the Craft Anything workflow (plan, review against the brief, build, critique with screenshots). The tool itself was not installed.

## 1. What shipped

| Area | Status | Where |
| --- | --- | --- |
| Design tokens | Done (SINC palette and type with Storehub's haldi accent, storefront theme tokens as CSS variables) | `src/app/globals.css`, `src/lib/theme/css.ts` |
| Higgsfield visuals | Done earlier; optional, with a per-store monthly cap and a price shown before each job | AI Studio, `src/lib/higgsfield.ts` |
| Colour studio | Done: HEX/RGB/HSL entry, a 171-swatch shade grid plus a free picker, 24 preset palettes (all pass WCAG AA), up to 12 saved palettes, colours pulled from the store logo, gradients, a contrast report with one-click fixes | `src/components/builder/studios.tsx`, `src/lib/theme/color.ts` |
| Typography | Done: 33 fonts; heading weight, case, tracking and size; body line height; button font and case | `src/lib/theme/fonts.ts` |
| Motion | Done: 10 entrance presets plus "none", a per-section override, speed, hover style; respects reduced motion | `globals.css`, `src/components/store/sections.tsx` |
| Builder | Extended (per-section entrance animation, the studios above). No new page types. | `src/components/builder` |
| Media studio | Unchanged from before: media library plus AI Studio | |
| AI writing | Done: provider chain with fallback, a breaker per provider, monthly credits, a cost log, and four tasks (product description, product search listing, store search listing, campaign draft) | `src/lib/ai` |
| Flash sales | Done: percent or flat, whole store, categories or chosen products, scheduled, countdown bar; checkout charges what the shopper saw | `/dashboard/sales`, `src/lib/pricing.ts` |
| GST | Done: off by default; store default and per-product rate, HSN codes, inclusive or exclusive prices, CGST+SGST or IGST by state, printable invoice | `/dashboard/tax`, `src/lib/checkout.ts` |
| Staff accounts | Done: invites by email, role presets, 10 permissions, owner-only payments, billing and staff, a store switcher, fail-closed route checks | `/dashboard/staff`, `src/lib/permissions.ts` |
| Email campaigns | Done: subscribers only, seven audience presets plus a city filter, live recipient count, test send, monthly quota per plan, queued sending that never double-sends, signed one-click unsubscribe | `/dashboard/campaigns`, `src/lib/campaigns.ts` |
| Loyalty and referrals | Done: points on delivered orders (taken back on cancel or refund, never below zero), redeemed for a coupon only that buyer can use; referral codes for friends' first orders, with the referrer rewarded on delivery | `/dashboard/loyalty`, `src/lib/loyalty.ts` |
| Scaling | Done: shared rate limits on Upstash Redis (per-instance without it), a global per-IP API budget, health checks (`/api/health`, `/api/health/ready`), a database-backed job queue with retries and dead letters, circuit breakers, structured logs | `src/lib/rate-limit.ts`, `src/lib/queue.ts`, `src/lib/breaker.ts` |
| Security and isolation | Done: every query scoped to the signed-in store; staff checks fail closed; an audit log for money, access, legal and settings changes | see section 3 |
| Shopper accounts | Done: per-store sign-in with a 6-digit email code (no passwords), order history for that email, rewards, checkout prefill. Hidden in production until email is configured. | `/s/[slug]/account`, `src/lib/shopper.ts` |
| Legal pages | Done: Privacy Policy (24 sections) and Terms (27 sections), versioned, editable in admin, with placeholders where business details are needed. Nothing was invented; consent and versions are recorded at signup. | `/privacy`, `/terms`, admin "Legal" tab |

## 2. Not done, or only partly done

These were in the master prompt or roadmap and are **not** finished:

- **Custom domains.** These need a Vercel API token and a domain-verification flow.
- **Multi-store per owner.** The store switcher handles owned and staff stores, but onboarding still allows one owned store.
- **Collections, bundles, customer groups, a general discount-rules engine.** Coupons and flash sales cover common cases; coupons stack on top of sales.
- **Refund workflow.** Refunds are marked by the merchant (which reverses points), not issued through the payment gateway from Storehub.
- **A unified AI workspace page.** AI writing sits inside the forms where the text is used, not on one dedicated screen.
- **End-to-end test suite.** There are unit tests and scripted HTTP checks, but no browser test runner in CI.

Known limitations of what did ship:

- **Invoices are printable order summaries.** They are not certified GST tax invoices: no e-invoicing (IRN/QR), and shipping is not taxed. The tax page tells merchants to check with their accountant.
- **Campaign emails send through the platform's SMTP account.** Without `SMTP_URL`, production refuses to send (drafts still save), and development prints emails to the log. There are no open or click statistics and no bounce handling.
- **The queue sweeper runs once a day on the Vercel Hobby plan.** Between runs, jobs are advanced when users load relevant pages. It is a database queue, not BullMQ.
- **No webhooks from Higgsfield.** Jobs are polled.
- **No Redis caching of pages or data.** Redis is used for rate limits only.
- **AI costs are estimates** from list prices (Opus 5.5 $4/$20, Haiku 5.5 $0.10/$0.50 per million tokens). The provider's invoice is the real figure.
- **AI fallback chain:** the backup (Haiku 5.5) takes over when the primary is down or overloaded, not when the primary refuses. Refusals use the API's own server-side fallback.

## 3. Security report

**Tenant isolation:**
- Every merchant API resolves the store from the session (`apiStore()`), then filters reads and writes by `storeId`.
- Ids from the request are re-checked against the store. For example, a sale's product and category ids are filtered to the store's own.
- **Cross-tenant probe** (December 2026, local): a second merchant's session tried 19 read, update, delete and send actions against the demo store's orders, invoices, products, categories, coupons, subscribers, sales, campaigns, loyalty balances and staff, plus a sale aimed at the demo store's product.
  - Every API action was refused (404) or was a scoped no-op that changed nothing; this was verified in the database afterwards.
  - The pages showed "Page not found" and no data.
  - The foreign product id was stripped from the sale.

**Staff permissions:**
- Each route needs a permission by longest-prefix match, and unlisted routes need "settings".
- The check uses a path header that middleware always overwrites, so a forged header is ignored.
- Requests with no path fail closed for non-owners.
- Invites store only a hash of the token, expire after 7 days, and must be accepted by the invited email address.

**Money paths:**
- Sale prices, tax and coupon rules are recomputed inside the order transaction.
- Referral codes can't be used by their owner, points coupons work only for their buyer, and referral codes work on first orders only.
- Point balances are changed with guarded atomic updates, and each order can earn once (unique ledger key).

**Shopper sign-in:**
- Codes are 6 digits, stored only as an HMAC, valid for 10 minutes and single-use, with 5 tries before the code dies (counted atomically).
- Code requests are capped at 5 per email per hour and 20 per IP per hour; checks are capped at 30 per IP per hour.
- Each store has its own session cookie (httpOnly, SameSite=Lax), and sessions are tied to the store. A token replayed as another store's cookie was refused.
- Sign-out deletes the session on the server, so an old cookie stops working.

**Email:**
- Unsubscribe links carry an HMAC of the subscriber id, checked with a constant-time compare.
- One-click unsubscribe (RFC 8058) is supported.
- Recipient rows are claimed before sending.
- Rows interrupted by a crash are marked failed, never resent.

**AI:**
- Calls run server-side only, and the key is never sent to the browser.
- Credits are reserved atomically and refunded when every provider fails.
- Each task checks the staff permission it needs.
- Prompts tell the model not to invent facts.

**Other:**
- An audit log covers staff, payments, tax, loyalty, campaigns, legal publishing, job retries and order changes.
- No secrets are in the repository. `.env.example` lists every variable with empty values.

**Hardening found and fixed during this work:**
- An empty `RATE_LIMIT_GLOBAL_PER_MIN` would have blocked all API traffic.
- Campaigns would have shown "Sent" without SMTP.
- Point reversals could have pushed balances negative.
- Named audience presets trusted client-sent filters.

## 4. Performance report

Measured from `next build` (Next.js 15.5, production):

| Route | First-load JS |
| --- | --- |
| Shared by all pages | 103 kB |
| Marketing home `/` | 189 kB |
| Log in / sign up | 111 kB |
| Storefront home `/s/[slug]` | 170 kB |
| Product page | 177 kB |
| Cart | 110 kB |
| Checkout | 115 kB |
| Order page (with rewards) | 156 kB |
| Merchant dashboard | 157 kB |
| Store builder | 238 kB |
| Middleware | 35.7 kB |

Other measures:
- **Storefront data:** deduplicated within a request (React `cache`), so a page loads the store, theme and live sales once. There is no cross-request data cache yet, so every storefront view queries the database; that is the first thing to add if traffic grows. Checkout reads sales fresh inside the order transaction.
- **Motion:** section reveals use one IntersectionObserver per section and do nothing under reduced motion.
- **First paint:** above-the-fold entrances (marketing hero, auth form, storefront hero copy) are CSS animations, so that content is in the server HTML and visible before JavaScript loads; they are switched off under reduced motion and for stores whose theme turns motion off.
- **Images:** every image goes through one `Img` component (lazy loading and async decoding; the hero and first gallery photo load eagerly at high priority). Photos are shrunk in the browser before upload (longest edge 1600px, WebP), so storefronts serve small files without a paid image-transform service.
- **Loading and errors:** skeleton screens for the storefront home and product pages; error boundaries with a retry for the app, dashboard and storefront.
- **Campaign sending:** runs in batches of 40 on the background queue, so request time doesn't grow with list size.

Not measured in this round: Lighthouse scores, real-user Core Web Vitals, and load tests. These should be run against the deployed site before calling it production-ready.

## 5. Testing

- **Unit tests:** 46 passing (`npx tsx --test tests/*.test.ts`). They cover permissions, rate limiting, colour and contrast maths, sale and GST calculations, audience segments, loyalty maths, and AI parsing and cost estimates.
- **TypeScript strict type-check** and a **production build** both pass.
- **Scripted HTTP checks against a local server:**
  - sale and GST quotes and orders (same-state and inter-state);
  - points earned once per order, redeemed, and reversed;
  - referral rules (self-use, stranger use, first-order-only);
  - campaign send, double-send guard, and forged and cross-store unsubscribe;
  - the AI chain against a local mock API: normal answer, primary down so the backup answers, everything down so the credit is refunded, and the breaker opening after repeated failures;
  - the cross-tenant probe in section 3.
- **Browser checks with screenshots:** sale bar and prices, invoice, flash sales page, rewards card, unsubscribe page, loyalty dashboard, campaign composer, product search listing with AI.
- **Not tested:**
  - real email delivery, because no SMTP was configured locally;
  - live Anthropic calls, because no key was configured locally (the request shape follows the current SDK documentation);
  - real payments.

## 6. Deployment report

**How it deploys:** push to `main`, then Vercel runs `prisma generate`, `prisma migrate deploy` and `next build`.

**Migrations in this release:** `3_queue_legal`, `4_staff_audit`, `5_sales_tax`, `6_campaigns_loyalty`, `7_ai_usage`. All are additive (new tables, new columns with defaults, new enums), with no drops, renames or type changes. Existing data is untouched, so no backup was required by the "back up before destructive migrations" rule. Taking a Neon branch snapshot first is still cheap insurance.

**Environment variables** (all listed in `.env.example`):

| Variable | Needed for | If missing |
| --- | --- | --- |
| `DATABASE_URL`, `APP_SECRET`, `APP_URL`, `ROOT_DOMAIN` | Everything | App won't start |
| `CRON_SECRET` | Protecting the queue sweeper | Sweeper endpoint unprotected |
| `SMTP_URL`, `MAIL_FROM` | Campaigns, staff invites, password reset | Campaigns can't send in production |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (or Vercel KV names) | Shared rate limits | Limits are per instance |
| `RATE_LIMIT_GLOBAL_PER_MIN` | Per-IP API budget | Defaults to 600 |
| `ANTHROPIC_API_KEY`, `AI_MODEL`, `AI_FALLBACK_MODEL` | AI writing | AI buttons hidden |
| `HIGGSFIELD_*` | AI Studio on platform keys | Merchants can add their own keys |
| `BLOB_READ_WRITE_TOKEN` | Photo storage on Vercel | Uploads go to local disk |

**Rollback:** redeploy the previous Vercel deployment. The new columns and tables are ignored by older code, so no down-migration is needed.

**After deploying:**
1. Check that `/api/health/ready` reports OK.
2. Sign in to admin, then confirm that the System tab shows the queue, Redis and cron status, and that the Legal tab shows the current versions.
3. Fill in the legal placeholders with the real business details. A lawyer should review the policies before launch.
