/**
 * Built-in first versions of the platform's legal documents. They are shown until a platform admin
 * publishes a version from the admin console, which then becomes version 2, 3 and so on.
 *
 * Anything in [square brackets] is a placeholder for details only the business can supply (legal name,
 * address, contacts). They are highlighted on the public page so nobody mistakes them for real details.
 * These texts describe how the software actually handles data; they are not legal advice and should be
 * reviewed by a qualified lawyer before relying on them.
 */

export const DEFAULT_PRIVACY = `This Privacy Policy explains what information Storehub collects, why, who it is shared with, and the choices you have. It applies to the Storehub website, the merchant dashboard, and online stores built on Storehub.

[Legal review pending: this policy has not yet been reviewed by legal counsel.]

## 1. Introduction

Storehub ("Storehub", "we", "us") is software that lets independent sellers ("merchants") run an online store, take orders and accept payments. Storehub is operated by [Company legal name], [registered address]. In this policy, "you" means anyone whose information we handle: merchants, their staff, and shoppers who visit or buy from a store.

## 2. Scope

This policy covers information processed through:

- Storehub's own website and sign-up pages;
- the merchant dashboard, store builder, AI Studio and admin tools;
- storefronts hosted on Storehub (pages under a store's link or custom domain).

It does not cover a merchant's own practices outside Storehub, or third-party sites a store links to. Each merchant is responsible for how they use their customers' information and may publish their own privacy notice on their store.

## 3. Information we collect

We collect information you give us, information created when you use Storehub, and a small amount of technical information from your device. The sections below list it by who you are.

## 4. Merchant information

When you create a store we collect:

- your name, email address, phone number and password (stored only as a salted hash, never in readable form);
- store details: store name, web address, logo, description, social links, WhatsApp number and policies;
- business and payout details you choose to add, such as a UPI ID or Razorpay API keys. Razorpay secret keys and AI provider keys are stored encrypted (AES-256-GCM) and are only decrypted on our servers when needed;
- products, prices, stock, images and videos you upload, and content you create in the store builder;
- support requests you send us.

## 5. Customer information

When a shopper buys from a store on Storehub, the store collects, through Storehub:

- name, phone number, email address (optional) and delivery address;
- the order: items, amounts, coupon used, payment method and status;
- reviews the shopper chooses to write after delivery, and email addresses entered into a store's newsletter form.

For this information the merchant decides why and how it is used; Storehub processes it on the merchant's behalf to run the store, and for the limited platform purposes described in section 10.

## 6. Account information

We keep a record of your sessions (a random session identifier, browser type and expiry) so you stay signed in, and a record of security-related events such as password resets. We also record which version of these terms and this policy you accepted, and when.

## 7. Payment-related information

Storehub does not collect or store full card numbers, UPI PINs or net-banking credentials.

- **Razorpay:** when a store accepts card, UPI or net-banking payments through Razorpay, the payment details are entered on Razorpay's checkout and processed by Razorpay. We receive and store the payment and order identifiers and the payment status, which we verify using Razorpay's signed webhooks.
- **Direct UPI:** when a store shows its own UPI ID or QR code, the payment goes straight from the shopper to the merchant. We only record what the merchant or shopper tells us about it (for example, a UTR number).
- **Cash on delivery:** no payment information is collected.
- **Storehub subscriptions:** merchants pay for paid plans through [billing provider]; the same principle applies.

## 8. Device and usage information

When you visit a store or the Storehub website we process:

- your IP address and browser user-agent, used for security, abuse prevention and rate limiting;
- store analytics events (a visit, a product view, an add-to-cart, a checkout start) linked to a random visitor identifier and the traffic source (for example Instagram or WhatsApp). These let merchants see how their store is doing. We do not use them to build advertising profiles or to track you across other websites.

## 9. Cookies and tracking technologies

Storehub uses one cookie: **sh_session**, a strictly necessary cookie that keeps merchants and admins signed in. It is HTTP-only and expires after 30 days or when you sign out.

Storefronts also store a few items in your browser's local storage, which never leave your device unless you check out:

- your cart and a cart identifier;
- a random visitor identifier and the source that brought you to the store (used for the store's analytics described above);
- your wishlist and recently viewed products;
- the delivery address you used last time, so checkout can fill it in;
- whether you have already seen a store's pop-up.

We do not use third-party advertising or analytics cookies. If a store embeds a video from YouTube or Vimeo, the player loads only after you press play, and that provider's own policy then applies. YouTube videos use YouTube's privacy-enhanced mode.

## 10. How we use information

We use information to:

- provide the service: host stores, take orders, show dashboards, send order and account emails and WhatsApp notifications;
- keep Storehub secure: detect and prevent fraud, abuse, brute-force attempts and spam, enforce rate limits;
- support merchants and answer questions;
- bill for paid plans;
- improve Storehub using aggregated, de-identified statistics;
- comply with legal obligations and enforce our Terms.

We do not sell personal information, and we do not use shoppers' information to market our own products to them.

## 11. AI and third-party processing

Some optional features send content to AI providers on a merchant's instruction:

- **AI writing** (product descriptions and other text): the product name, category and notes the merchant types are sent to Anthropic, PBC to generate a draft. Shopper information is never included.
- **AI Studio** (images and video): see section 12.

These features only run when a merchant uses them. Generated text and media are drafts; merchants review them before publishing.

## 12. Higgsfield media generation

AI Studio uses Higgsfield ([Higgsfield legal entity]) to generate images and videos. When a merchant starts a generation:

- the prompt, the chosen settings and, for "animate a photo", the selected image are sent to Higgsfield;
- the merchant's own Higgsfield API keys are used where they have connected them, and Higgsfield bills them directly; otherwise Storehub's account is used within the plan's monthly allowance;
- results are downloaded into the store's own Storehub media library, because Higgsfield deletes them after about seven days.

Merchants should not include personal information about other people in prompts or source images.

## 13. Payment gateway integrations

Razorpay Software Private Limited processes online payments for stores that enable it, under its own terms and privacy policy. Storehub passes Razorpay the order amount, the store's reference and the shopper's contact details needed for the payment, and receives payment status back.

## 14. Hosting and infrastructure providers

Storehub runs on service providers that process data on our behalf:

- **Vercel Inc.:** application hosting, content delivery and file storage (Vercel Blob) for uploaded images and videos;
- **Neon Inc.:** the database that stores accounts, stores, products and orders;
- **[Email delivery provider]:** sending account and order emails;
- **Meta Platforms (WhatsApp Business Platform):** sending order notifications to merchants who enable them;
- **[Redis / cache provider], if enabled:** short-lived counters used for rate limiting. These hold IP addresses or account identifiers for at most a few minutes.

## 15. Data sharing

We share information only:

- with the merchant whose store you bought from or interacted with;
- with the providers listed in sections 11 to 14, to perform services for us;
- when required by law, court order or a valid request from a government authority;
- to protect the rights, safety or property of Storehub, merchants, shoppers or the public;
- as part of a merger, acquisition or sale of assets, in which case we will tell affected users.

## 16. Data retention

- Merchant accounts and store data are kept while the account is active.
- Order records may be kept for [retention period] after an order to meet tax, accounting and dispute obligations.
- Session records expire after 30 days; password reset links after 1 hour.
- Analytics events are kept for [retention period] and then deleted or aggregated.
- Rate-limit counters expire within minutes.
- Backups are kept for [backup retention period] and then overwritten.

## 17. Data security

We use measures appropriate to a service of this kind, including: HTTPS for all traffic; salted password hashing (bcrypt); encryption of stored payment and AI provider secrets; strict separation so each store can only access its own data; signed webhooks; rate limiting and brute-force protection; and access to production systems limited to people who need it. No system is perfectly secure; if we learn of a breach affecting your information we will notify you and the authorities as required by law.

## 18. Data deletion

Merchants can delete products, media, subscribers and other store content from the dashboard at any time. To close an account and delete its store data, contact us at [privacy contact email]. We will delete or anonymise it within [deletion period], except where we must keep records by law.

Shoppers who want their information deleted should first contact the store they bought from, since the merchant controls that data. You can also contact us and we will pass the request on and help.

## 19. Your rights

Depending on where you live, and subject to applicable law (in India, including the Digital Personal Data Protection Act, 2023 once its provisions are in force), you may have the right to:

- access the personal information we hold about you;
- correct or update it;
- ask us to delete it;
- withdraw consent where we rely on consent;
- nominate another person to exercise your rights;
- complain to us and, where available, to a data protection authority.

To exercise these rights, contact us using the details in section 24. We may need to verify your identity first.

## 20. Grievance and privacy contact

Grievance Officer: [Name]
Email: [grievance email]
Address: [postal address]

We aim to acknowledge complaints within [acknowledgement time] and resolve them within [resolution time].

## 21. International data transfers

Some of our providers (for example Vercel, Neon, Anthropic and Higgsfield) may process information outside India, including in the United States. Where we transfer information abroad we rely on contractual commitments from those providers and the safeguards required by applicable law.

## 22. Children's privacy

Storehub is not intended for children. Merchants must be adults able to enter a contract. We do not knowingly collect information from children; if you believe a child has given us personal information, contact us and we will delete it.

## 23. Changes to this policy

We may update this policy. Each published version is numbered and dated, and earlier versions stay available below. If a change materially affects how we use your information, we will tell merchants by email or in the dashboard before it takes effect.

## 24. Contact information

[Company legal name]
[Registered address]
Email: [contact email]
`;

export const DEFAULT_TERMS = `These Terms and Conditions ("Terms") govern your use of Storehub. By creating an account or using Storehub you agree to them. If you use Storehub on behalf of a business, you agree on its behalf.

[Legal review pending: these terms have not yet been reviewed by legal counsel.]

## 1. Acceptance of terms

By signing up, ticking the box at sign-up, or using Storehub, you accept these Terms and our Privacy Policy. If you do not agree, do not use Storehub.

## 2. Eligibility

You must be at least 18 years old and able to form a binding contract under the laws that apply to you. You must not be barred from using the service under any law, and you must have any licences and registrations your business needs (for example GST registration where required).

## 3. Account registration

You must give accurate information and keep it up to date. You are responsible for keeping your password secret and for everything that happens under your account, including actions by staff you invite. Tell us straight away at [support email] if you suspect unauthorised use.

## 4. Merchant responsibilities

As a merchant you are the seller of record for everything sold in your store. You are responsible for:

- the products you list, their descriptions, prices, quality, safety and legality;
- fulfilling orders, delivery, returns, refunds and customer service;
- your own store policies (returns, shipping, privacy) and complying with them;
- taxes on your sales, invoices you issue, and any registrations you need;
- complying with consumer protection, e-commerce, advertising and data protection laws that apply to you;
- how you use your customers' personal information, including newsletter emails.

## 5. Store ownership

Your store, its name, your products and your customer relationships belong to you. Your store's web address on Storehub (for example a sub-path or subdomain) is provided as part of the service and may not be transferred except as we allow. If you connect your own domain, you remain its owner.

## 6. Platform services

Storehub provides software to build and run an online store: storefront hosting, a store builder, product and order management, checkout, analytics, and optional AI tools. Features differ by plan, as described on the [pricing page](/pricing). We may add, change or remove features; if we remove a core feature you pay for, we will give reasonable notice.

## 7. Subscription plans

Storehub offers a free plan and paid plans. Plan limits (for example number of products, AI usage or media storage) are shown on the pricing page and in your dashboard. If you exceed a limit, some actions may be blocked until you upgrade or remove content.

## 8. Payments and billing

Paid plans are billed in advance, monthly or yearly, in Indian Rupees, through [billing provider]. Prices include or exclude GST as shown at checkout. If a payment fails we may retry, ask you to update your payment method, and move the store to the free plan if it stays unpaid. Storehub charges no commission on your store's sales; payment gateways you use charge their own fees.

## 9. Refunds and cancellations

You can cancel a paid plan at any time; it stays active until the end of the period you have paid for. [Refund policy for subscription fees, for example: fees already paid are not refunded except where required by law.] Refunds to your customers for their orders are your responsibility and are handled through the payment method they used.

## 10. Prohibited activities

You must not use Storehub to:

- sell anything illegal, counterfeit, stolen or that infringes someone else's rights;
- sell prohibited or restricted goods, including those listed in [link to prohibited items list] and those prohibited by our payment partners;
- mislead or defraud shoppers, including fake reviews, fake discounts or fake scarcity;
- send spam or messages people have not agreed to receive;
- upload malware, or attempt to break into, overload, scrape or reverse-engineer Storehub or other stores;
- get around plan limits, rate limits or security controls;
- publish content that is hateful, harassing, sexually exploitative or that endangers children.

## 11. Product listings

Listings must be accurate and must not infringe intellectual property. We may remove listings that break these Terms or the law, and we will tell you when we do unless the law prevents it.

## 12. Intellectual property

Storehub's software, design, brand and documentation belong to [Company legal name] or its licensors. We give you a limited, non-exclusive, non-transferable right to use Storehub for running your store while your account is in good standing. Themes and templates are licensed for use on Storehub only.

## 13. Merchant content ownership

You keep ownership of everything you upload or create in your store ("Merchant Content"). You give us a worldwide, royalty-free licence to host, copy, display, resize and transmit Merchant Content only as needed to run and promote your store on Storehub, for as long as it is on Storehub (and for a reasonable time in backups afterwards). You confirm you have the rights to everything you upload.

## 14. AI-generated content

Storehub's AI features (AI writing and AI Studio) produce drafts based on your instructions. You are responsible for reviewing AI output before publishing it, and for making sure it is accurate and does not infringe anyone's rights. As between you and Storehub, you own the output you generate, subject to the terms of the underlying AI provider. AI output may not be unique, and similar output may be generated for others.

## 15. Third-party integrations

Storehub works with third-party services such as Razorpay, WhatsApp, YouTube and Higgsfield. Your use of them is governed by their own terms. We are not responsible for third-party services, their availability or their charges.

## 16. Higgsfield usage and costs

AI Studio uses Higgsfield to generate images and videos.

- If you connect your own Higgsfield API keys, generations are billed by Higgsfield to your Higgsfield account. Storehub shows an estimated cost before you generate, but Higgsfield's actual charge applies.
- If your plan includes Storehub's shared AI allowance, usage beyond the monthly allowance shown in AI Studio is blocked until the next month or until you connect your own keys.
- Generations that fail or are blocked for safety are not charged by Higgsfield, as far as Higgsfield's own policy provides.
- You must not use AI Studio to create content that is illegal, deceptive, sexually explicit, or that depicts real people without their permission.

## 17. Payment processing

Online payments are processed by Razorpay or other payment providers under an agreement between you and that provider. Storehub is not a payment provider, does not hold your customers' money, and is not a party to transactions between you and your customers. Direct UPI payments go straight to the account you specify.

## 18. Service availability

We work to keep Storehub available and fast, but we do not promise uninterrupted or error-free service. Planned maintenance will be announced where practical. Features that depend on third parties (payments, AI, messaging) may be unavailable when those providers are; the rest of your store keeps working.

## 19. Account suspension

We may suspend a store or account, with notice where practical, if: you break these Terms or the law; a payment provider or authority asks us to; your store puts shoppers, Storehub or others at risk; or your subscription is unpaid. We will tell you why unless we are legally prevented from doing so, and restore access once the issue is fixed.

## 20. Account termination

You can close your account at any time by contacting [support email]. We may terminate accounts for serious or repeated breaches of these Terms. After termination, your store goes offline. You can ask for an export of your products and orders within [export period] of termination; after that we may delete your data as described in the Privacy Policy.

## 21. Data and backups

We back up the database regularly, but you are responsible for keeping your own copies of important information. You can export products, customers and subscribers as CSV files from the dashboard at any time.

## 22. Limitation of liability

To the extent permitted by law: Storehub is provided "as is"; we are not liable for indirect, incidental, special or consequential losses, or for lost profits, revenue or data; and our total liability for any claim relating to Storehub is limited to the amount you paid us in the [12] months before the claim. Nothing in these Terms limits liability that cannot be limited by law.

## 23. Indemnification

You agree to defend and compensate Storehub and its officers and employees for claims, losses and costs arising from your products, your Merchant Content, your dealings with your customers, or your breach of these Terms or the law.

## 24. Dispute resolution

If you have a dispute with us, please contact [support email] first so we can try to resolve it informally within [30] days. [Arbitration or court process, seat and language, to be confirmed by legal counsel.]

## 25. Governing law

These Terms are governed by the laws of India. Subject to section 24, the courts at [city] have exclusive jurisdiction.

## 26. Amendments

We may change these Terms. Each published version is numbered and dated, and earlier versions stay available below. For material changes we will notify merchants by email or in the dashboard at least [notice period] before they take effect. Continuing to use Storehub after that date means you accept the new Terms.

## 27. Contact details

[Company legal name]
[Registered address]
Email: [support email]
`;
