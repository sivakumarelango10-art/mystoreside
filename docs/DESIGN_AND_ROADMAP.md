# Storehub: design system and feature roadmap

## 1. Audit of the current UI

| Area | Weakness | Fix |
| --- | --- | --- |
| Colour | Moss green + orange + cream reads rustic and close to the generic "warm cream + clay" look. Orange CTAs on green fight each other. | New identity built on indigo dye and haldi (turmeric), see below. |
| Hierarchy | Primary buttons (orange) and status colours (orange "New" badge) share a hue, so nothing signals "the one action". | One interactive colour (indigo) and one attention colour (haldi) reserved for the single most important CTA per screen. |
| Surfaces | Paper/cream/sand are three near-identical warm whites. | Porcelain background, white surfaces, one cool tint. |
| Builder | Missing version history, rollback, video, newsletter, trust badges. | Added (phase 1). |

## 2. Visual identity: "Indigo & Haldi"

Rooted in the subject: most Storehub sellers sell textiles, jewellery, food and crafts from India. Indigo dye and haldi yellow are the two colours every one of those markets shares, and together they are not the purple-gradient SaaS look or the cream/clay look.

| Token | Hex | Role |
| --- | --- | --- |
| `night` | `#14163F` | Dominant dark: marketing hero, dashboard sidebar, footers |
| `brand` | `#4338CA` | Interactive: primary buttons, links, focus, active states (white text 7.6:1) |
| `brand-dark` | `#3730A3` | Hover/pressed |
| `brand-soft` | `#ECEBFD` | Selected rows, soft badges |
| `haldi` | `#F6B40E` | Attention: the one hero CTA, "most picked", highlights (ink text 10:1) |
| `tint` | `#E8F1FF` | Alternate soft surface for feature tiles |
| `mist` | `#EEF0FF` | Light text on `night` |
| `paper` | `#F8F8FB` | App background (porcelain) |
| `sand` | `#EFF0F6` | Inputs, code chips, skeletons |
| `line` | `#E2E4EE` | Borders |
| `ink` / `ink-2` / `muted` | `#12142B` / `#2C2F4A` / `#636781` | Text |
| `good` / `warn` / `bad` | `#0F8A5F` / `#B7791F` / `#D93A3A` | Status |

Typography stays: Bricolage Grotesque (display, opsz/wdth), Instrument Sans (UI), Fraunces only in the wordmark.
Shape: 12/16/24px radii by hierarchy (controls / cards / feature panels), soft indigo-tinted shadow.
Signature: the awning scallop edge, now in indigo with haldi stripes on the logo.
Motion: one orchestrated hero moment per page, response-to-action motion elsewhere, `prefers-reduced-motion` respected.

## 3. Feature gap analysis

Compared with Shopify, WooCommerce, BigCommerce, Wix, Squarespace and Framer Commerce, plus StoreCub.

Already in Storehub: products/variants/categories, CSV import, orders, labels, coupons, abandoned carts, customers, analytics, UPI/COD/Razorpay, shipping slabs, AI descriptions, visual builder, media library, support, admin.

| Gap | Competitors | Impact | Effort | Phase | Status |
| --- | --- | --- | --- | --- | --- |
| Theme version history + rollback | Shopify, Wix | Merchant safety | S | 1 | Shipped |
| Video, newsletter, trust-badge sections | All | Conversion / retention | S | 1 | Shipped |
| Newsletter subscribers (store + export) | All | Retention | S | 1 | Shipped |
| Product reviews and ratings (moderated) | All (apps on Shopify) | Conversion | M | 1 | Shipped |
| Wishlist + recently viewed | Shopify apps, Wix | Conversion | S | 1 | Shipped |
| Product CSV export | All | Productivity | S | 1 | Shipped |
| Per-store favicon | All | Brand | S | 1 | Shipped |
| AI Studio (Higgsfield images/video, optional) | Shopify Magic, Wix AI | Differentiation | M | 1 | Shipped |
| Flash sales (scheduled sale price) | Shopify, BigCommerce | Conversion | M | 2 | Shipped |
| Customer accounts + order history | All | Retention | L | 2 | Not started (rewards live on the order link for now) |
| Email campaigns to subscribers | Shopify Email, Wix | Retention | L (needs ESP) | 2 | Shipped (SMTP) |
| Loyalty points / referrals | Apps | Retention | L | 3 | Shipped |
| Staff accounts + permissions | Shopify, BigCommerce | Productivity | L | 2 | Shipped |
| Custom domains (Vercel domains API) | All | Brand | M (needs Vercel token) | 2 | Not started (needs a Vercel token) |
| Multi-store per owner | Shopify orgs | Productivity | M | 3 | Partial: switcher works; creating a second store is still blocked |
| GST tax rules per category | Indian platforms | Compliance | M | 2 | Shipped as per-product rate + store default |

Phase 2 and most of Phase 3 shipped in December 2026: flash sales, GST, staff accounts, email campaigns with segments, loyalty points and referrals, plus an AI provider layer with fallback and cost tracking. See [FINAL_REPORT.md](FINAL_REPORT.md) for what is left.

Phase 1 ships in this release: theme version history with rollback, video / newsletter / trust-badge sections with per-section spacing, a subscriber list with CSV export, buyer reviews (delivered orders only, merchant-moderated, stars on cards and product pages, `aggregateRating` JSON-LD), wishlist and recently viewed, product CSV export, per-store favicon, and AI Studio. Phase 2 and 3 each need either an external service the store owner must connect (email provider, Vercel token) or a data model change large enough to deserve its own release.

## 4. Higgsfield AI Studio architecture

- Optional. Dashboard → AI Studio asks the store owner to connect their own keys (checked with a free estimate call before saving). If the platform sets `HIGGSFIELD_KEY_ID`/`HIGGSFIELD_KEY_SECRET`, paid-plan stores can use those instead, capped at `HIGGSFIELD_MONTHLY_USD_PER_STORE` (default $5) per calendar month.
- Credentials are stored AES-256-GCM encrypted (`src/lib/crypto.ts`) and only decrypted server-side.
- Jobs: `POST /api/studio/jobs` submits to `https://api.higgsfield.ai/{model}` with `Authorization: Key id:secret` and an `Idempotency-Key`. A `GenerationJob` row records status, prompt, model, estimated cost (from `POST /estimate/{model}`).
- Status is polled from the browser through `GET /api/studio/jobs/:id`, which asks Higgsfield and, on `completed`, claims the job (`completed` → `saving`, so two polls can't save twice), copies every output into Storehub storage (Higgsfield deletes results after 7 days; https only, 80 MB cap, bytes must sniff as an image or MP4/WebM) and creates a `MediaAsset` for each. A save that dies mid-way is retried after three minutes.
- Guards: at most four running jobs per store, 30 submissions an hour, and the media library must have room before a job starts. Image-to-video can only animate a picture the store already owns.
- Models: SOUL V2 (`higgsfield-ai/soul/v2/standard`) for images, Wan 2.6 (`wan/v2.6/text-to-video`, `wan/v2.6/image-to-video`) for video.
- Usage: the studio shows every job with its estimated USD cost and a monthly total. Failed/nsfw jobs are not charged by Higgsfield and are shown as such.
