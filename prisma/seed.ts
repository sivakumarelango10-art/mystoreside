/**
 * Seeds a platform admin and a fully populated demo store.
 *   admin@storehub.local / Admin@12345   -> /admin
 *   demo@storehub.local  / Demo@12345    -> /dashboard (store: /s/demo-threads)
 * Safe to re-run: it removes the demo users first.
 *
 * Against a non-local database (e.g. production on Vercel) the seed is locked down:
 * no admin account is created and the demo merchant gets a random, unprinted password,
 * so the public demo store can be browsed but nobody can log into it.
 * Images go to Vercel Blob when BLOB_READ_WRITE_TOKEN is set.
 */
import { PrismaClient, type OrderStatus, type PaymentMethod, type PaymentStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";

const db = new PrismaClient();
const UPLOAD_DIR = process.env.UPLOAD_DIR || "./storage/uploads";
const tok = (n = 18) => randomBytes(n).toString("base64url");
const dbHost = (() => {
  try {
    return new URL(process.env.DATABASE_URL ?? "").hostname;
  } catch {
    return "";
  }
})();
const LOCAL = ["localhost", "127.0.0.1", "::1", "db"].includes(dbHost);
const ADMIN_PASSWORD = LOCAL ? "Admin@12345" : null;
const DEMO_PASSWORD = LOCAL ? "Demo@12345" : tok(24);

function art(seed: number, label: string, palette: [string, string, string]) {
  const [a, b, c] = palette;
  const shapes = [
    `<circle cx="400" cy="420" r="210" fill="${c}" opacity=".9"/><circle cx="400" cy="420" r="120" fill="${a}" opacity=".55"/>`,
    `<rect x="210" y="210" width="380" height="420" rx="190" fill="${c}" opacity=".9"/><rect x="300" y="300" width="200" height="240" rx="100" fill="${a}" opacity=".5"/>`,
    `<path d="M400 170 L620 600 L180 600 Z" fill="${c}" opacity=".9"/><circle cx="400" cy="470" r="80" fill="${a}" opacity=".55"/>`,
    `<g fill="${c}" opacity=".9">${Array.from({ length: 6 }, (_, i) => `<circle cx="${250 + (i % 3) * 150}" cy="${330 + Math.floor(i / 3) * 170}" r="62"/>`).join("")}</g>`,
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="800" height="800" fill="url(#g)"/>${shapes[seed % shapes.length]}<text x="400" y="735" font-family="Georgia,serif" font-size="34" text-anchor="middle" fill="#fff" opacity=".85">${label.replace(/&/g, "&amp;")}</text></svg>`;
}

const PALETTES: [string, string, string][] = [
  ["#f3c6a5", "#d9774b", "#fff4ea"], ["#bcd8c6", "#4f8a6b", "#eef7f1"], ["#d9c8ec", "#7e5aa8", "#f6f0fb"], ["#f6dd9b", "#c99a2e", "#fff8e6"],
  ["#f2b8c6", "#c2516f", "#fff0f4"], ["#b9d3ee", "#3f6f9e", "#eef5fc"], ["#e6d3c3", "#8b5e3c", "#fbf5ef"], ["#c9e4e1", "#2f7f78", "#eefaf8"],
];

const CATALOG = [
  { cat: "Kurtas", items: [["Block-print cotton kurta", 899, 1299, "Size", ["S", "M", "L", "XL"]], ["Chikankari straight kurta", 1499, 1899, "Size", ["S", "M", "L"]], ["Indigo dabu A-line kurta", 1199, null, "Size", ["M", "L", "XL"]]] },
  { cat: "Sarees", items: [["Handloom cotton saree · rust", 2499, 2999, null, null], ["Silk-blend zari saree · teal", 3899, 4599, null, null], ["Mulmul everyday saree", 1699, null, null, null]] },
  { cat: "Dupattas", items: [["Bandhani dupatta", 649, 799, null, null], ["Ajrakh print stole", 549, null, null, null]] },
  { cat: "Jewellery", items: [["Oxidised jhumka set", 349, 499, null, null], ["Pearl drop earrings", 449, null, null, null], ["Temple-style choker", 1299, 1599, null, null]] },
] as const;

const DESCRIPTIONS = [
  "Soft, breathable cotton that stays comfortable through long days. Hand block-printed by artisans, so every piece has tiny variations that make it yours.\nGentle hand wash in cold water. Dry in shade.",
  "A piece you'll reach for again and again. Lightweight fabric, clean finishing and a relaxed fit that works for office days and family dinners.\nDry clean recommended for the first wash.",
  "Made in small batches. Colours may vary slightly from photos due to natural dyes and screen settings.\nStore in a cool, dry place.",
];

const NAMES = ["Ananya Iyer", "Priya Sharma", "Kavya Reddy", "Meera Nair", "Sneha Patil", "Divya Menon", "Aisha Khan", "Ritika Gupta", "Pooja Das", "Lakshmi Rao", "Neha Joshi", "Harini S", "Fatima Shaikh", "Riya Banerjee", "Shruti Kulkarni"];
const CITIES: [string, string, string][] = [["Chennai", "Tamil Nadu", "600017"], ["Bengaluru", "Karnataka", "560034"], ["Mumbai", "Maharashtra", "400050"], ["Hyderabad", "Telangana", "500081"], ["Kochi", "Kerala", "682020"], ["Pune", "Maharashtra", "411004"], ["Kolkata", "West Bengal", "700019"], ["Delhi", "Delhi", "110024"]];
const SOURCES = ["instagram", "instagram", "instagram", "whatsapp", "whatsapp", "direct", "facebook"];

function rand<T>(arr: readonly T[], i: number) {
  return arr[i % arr.length];
}

async function main() {
  await db.user.deleteMany({ where: { email: { in: ["admin@storehub.local", "demo@storehub.local"] } } });
  await db.store.deleteMany({ where: { slug: "demo-threads" } });

  if (ADMIN_PASSWORD) {
    await db.user.create({
      data: { email: "admin@storehub.local", name: "Platform Admin", role: "ADMIN", passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12) },
    });
  }
  const merchant = await db.user.create({
    data: { email: "demo@storehub.local", name: "Lakshmi Narayanan", phone: "9876543210", passwordHash: await bcrypt.hash(DEMO_PASSWORD, 12) },
  });

  const store = await db.store.create({
    data: {
      ownerId: merchant.id,
      name: "Threads & Co.",
      slug: "demo-threads",
      tagline: "Handblock prints, handloom sarees and little everyday joys — shipped from Chennai.",
      about: "Threads & Co. started as an Instagram page in 2021 with ten kurtas and a lot of hope. Today we work with weaving and printing families across Rajasthan, Gujarat and Tamil Nadu, and pack every order ourselves.",
      niche: "Fashion",
      themeColor: "#C2470A",
      accentColor: "#1F3B2D",
      fontStyle: "classic",
      announcement: "Free shipping above ₹999 · COD available across India",
      whatsapp: "9876543210",
      email: "hello@threadsandco.example",
      instagram: "threadsandco.example",
      seoTitle: "Threads & Co. — handblock kurtas & handloom sarees",
      seoDescription: "Shop handblock-printed kurtas, handloom sarees and jewellery. UPI and cash on delivery across India.",
      returnPolicy: "Damaged or wrong item? Message us on WhatsApp within 48 hours of delivery with an unboxing video and we'll replace it or refund you in full.\n\nSize exchanges are free within 7 days for unworn items with tags.",
      shippingPolicy: "Orders ship within 1–2 working days from Chennai. Delivery takes 3–7 working days depending on your pincode. You'll get tracking on WhatsApp.",
      privacyPolicy: "We use your name, phone and address only to deliver your order and share updates. We never sell or share your details.",
      termsPolicy: "Prices include GST. Handmade products may have small irregularities — that's part of their charm, not a defect.",
      upiEnabled: true,
      upiId: "threadsandco@okexample",
      upiName: "Threads and Co",
      codEnabled: true,
      shippingMode: "FLAT",
      flatShippingFee: 7900,
      freeShippingAbove: 99900,
      shipFromName: "Threads & Co.",
      shipFromPhone: "9876543210",
      shipFromLine1: "No. 12, 3rd Cross Street",
      shipFromLine2: "Besant Nagar",
      shipFromCity: "Chennai",
      shipFromState: "Tamil Nadu",
      shipFromPincode: "600090",
      plan: "GROWTH",
      planRenewsAt: new Date(Date.now() + 21 * 86400_000),
      orderSeq: 1000,
    },
  });

  const dir = path.resolve(UPLOAD_DIR, store.id);
  const img = async (name: string, svg: string) => {
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`stores/${store.id}/${name}`, svg, { access: "public", contentType: "image/svg+xml", allowOverwrite: true });
      return blob.url;
    }
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), svg);
    return `/uploads/${store.id}/${name}`;
  };

  await db.banner.createMany({
    data: [
      { storeId: store.id, title: "The festive edit is here", subtitle: "Handloom sarees and zari dupattas, ready to ship", ctaLabel: "Shop the edit", ctaUrl: "#products", position: 0, imageUrl: await img("banner-1.svg", art(1, "", ["#c2470a", "#7a2b06", "#f0b28a"])) },
      { storeId: store.id, title: "Kurtas under ₹999", subtitle: "Breathable cotton for every day", ctaLabel: "Browse kurtas", ctaUrl: "?c=kurtas#products", position: 1, imageUrl: await img("banner-2.svg", art(3, "", ["#1f3b2d", "#0f2219", "#9cc3ad"])) },
    ],
  });

  type P = { id: string; name: string; price: number; variants: { id: string; name: string }[]; image: string };
  const products: P[] = [];
  let seed = 0;
  for (const [ci, group] of CATALOG.entries()) {
    const cat = await db.category.create({ data: { storeId: store.id, name: group.cat, slug: group.cat.toLowerCase(), position: ci } });
    for (const [name, price, mrp, optionName, values] of group.items) {
      const palette = PALETTES[seed % PALETTES.length];
      const images = [
        await img(`p${seed}-a.svg`, art(seed, name, palette)),
        await img(`p${seed}-b.svg`, art(seed + 1, "", [palette[1], palette[0], palette[2]])),
      ];
      const variantRows = values ? values.map((v, i) => ({ name: v, stock: i === values.length - 1 ? 1 : 6 + i * 2, position: i })) : [];
      const p = await db.product.create({
        data: {
          storeId: store.id,
          categoryId: cat.id,
          name,
          slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
          description: DESCRIPTIONS[seed % DESCRIPTIONS.length],
          price: price * 100,
          compareAtPrice: mrp ? mrp * 100 : null,
          costPrice: Math.round(price * 0.55) * 100,
          stock: values ? variantRows.reduce((s, v) => s + v.stock, 0) : seed % 5 === 0 ? 2 : 8 + seed,
          weightGrams: group.cat === "Sarees" ? 700 : group.cat === "Jewellery" ? 80 : 300,
          featured: seed % 3 === 0,
          optionName: optionName ?? null,
          views: 40 + ((seed * 37) % 260),
          images: { create: images.map((url, position) => ({ url, position })) },
          variants: { create: variantRows },
        },
        include: { variants: true },
      });
      products.push({ id: p.id, name: p.name, price: p.price, variants: p.variants, image: images[0] });
      seed++;
    }
  }

  await db.coupon.createMany({
    data: [
      { storeId: store.id, code: "FESTIVE15", type: "PERCENT", value: 15, minOrder: 149900, maxDiscount: 50000, usageLimit: 200, usedCount: 23, expiresAt: new Date(Date.now() + 20 * 86400_000) },
      { storeId: store.id, code: "WELCOME100", type: "FLAT", value: 10000, minOrder: 79900, usedCount: 41 },
      { storeId: store.id, code: "DIWALI25", type: "PERCENT", value: 25, minOrder: 0, active: false, usedCount: 88, expiresAt: new Date(Date.now() - 25 * 86400_000) },
    ],
  });

  // Orders over the last 30 days
  const statuses: OrderStatus[] = ["DELIVERED", "DELIVERED", "DELIVERED", "SHIPPED", "PROCESSING", "CONFIRMED", "PENDING", "CANCELLED"];
  const customers = new Map<string, string>();
  let number = 1000;
  for (let i = 0; i < 46; i++) {
    const daysAgo = Math.floor((i * 29) / 46) + (i % 3 === 0 ? 0.3 : 0);
    const createdAt = new Date(Date.now() - (29 - daysAgo) * 86400_000 - (i % 7) * 3600_000);
    const name = rand(NAMES, i * 7 + (i % 4));
    const phone = `9${String(800000000 + ((NAMES.indexOf(name) * 7919) % 99999999)).padStart(9, "0")}`;
    const [city, state, pincode] = rand(CITIES, NAMES.indexOf(name));
    const lines = Array.from({ length: 1 + (i % 3 === 0 ? 1 : 0) + (i % 7 === 0 ? 1 : 0) }, (_, j) => {
      const p = products[(i * 3 + j * 5) % products.length];
      const v = p.variants.length ? p.variants[(i + j) % p.variants.length] : null;
      return { p, v, qty: 1 + ((i + j) % 4 === 0 ? 1 : 0) };
    });
    const subtotal = lines.reduce((s, l) => s + l.p.price * l.qty, 0);
    const discount = i % 6 === 0 ? Math.min(Math.floor((subtotal * 0.15) / 100) * 100, 50000) : 0;
    const shipping = subtotal - discount >= 99900 ? 0 : 7900;
    const total = subtotal - discount + shipping;
    const isRecent = 29 - daysAgo < 2;
    const status: OrderStatus = isRecent ? (i % 2 ? "PENDING" : "CONFIRMED") : statuses[i % statuses.length];
    const method: PaymentMethod = i % 3 === 0 ? "COD" : "UPI";
    const paymentStatus: PaymentStatus =
      status === "CANCELLED" ? "UNPAID" : method === "COD" ? (status === "DELIVERED" ? "PAID" : "UNPAID") : status === "PENDING" && i % 4 === 1 ? "AWAITING_CONFIRMATION" : status === "PENDING" ? "UNPAID" : "PAID";
    number++;

    let customerId = customers.get(phone);
    if (!customerId) {
      const c = await db.customer.create({ data: { storeId: store.id, name, phone, city, createdAt, email: i % 2 ? `${name.split(" ")[0].toLowerCase()}@mail.example` : null } });
      customerId = c.id;
      customers.set(phone, customerId);
    }
    if (status !== "CANCELLED") {
      await db.customer.update({ where: { id: customerId }, data: { orderCount: { increment: 1 }, totalSpent: { increment: total }, lastOrderAt: createdAt } });
    }

    await db.order.create({
      data: {
        storeId: store.id,
        number,
        publicToken: tok(),
        customerId,
        customerName: name,
        phone,
        email: i % 2 ? `${name.split(" ")[0].toLowerCase()}@mail.example` : null,
        addressLine1: `${10 + i}, ${rand(["Gandhi Street", "MG Road", "Lake View Colony", "2nd Main Road", "Park Avenue"], i)}`,
        addressLine2: rand(["Near temple", null, "Opp. bus stand", null], i),
        city,
        state,
        pincode,
        subtotal,
        discount,
        couponCode: discount ? "FESTIVE15" : null,
        shipping,
        total,
        status,
        paymentMethod: method,
        paymentStatus,
        paymentRef: method === "UPI" && paymentStatus !== "UNPAID" ? `4${String(10000000000 + i * 7341).slice(0, 11)}` : null,
        trackingCarrier: ["SHIPPED", "DELIVERED"].includes(status) ? rand(["Delhivery", "India Post", "DTDC"], i) : null,
        trackingNumber: ["SHIPPED", "DELIVERED"].includes(status) ? `TRK${100200 + i * 13}` : null,
        source: rand(SOURCES, i),
        weightGrams: 300 * lines.length,
        createdAt,
        items: {
          create: lines.map((l) => ({ productId: l.p.id, variantId: l.v?.id, name: l.p.name, variantName: l.v?.name, imageUrl: l.p.image, price: l.p.price, quantity: l.qty })),
        },
        events: {
          create: [
            { message: `Order placed · ${method === "COD" ? "Cash on delivery" : "UPI"}`, createdAt },
            ...(status !== "PENDING" ? [{ message: `Status → ${status.charAt(0) + status.slice(1).toLowerCase()}`, createdAt: new Date(createdAt.getTime() + 6 * 3600_000) }] : []),
          ],
        },
      },
    });
  }
  await db.store.update({ where: { id: store.id }, data: { orderSeq: number } });

  // Storefront traffic for analytics
  const events: { storeId: string; type: "VISIT" | "PRODUCT_VIEW" | "ADD_TO_CART" | "CHECKOUT_START"; visitorId: string; productId?: string; source: string; createdAt: Date }[] = [];
  for (let d = 0; d < 30; d++) {
    const visits = 18 + ((d * 13) % 22);
    for (let v = 0; v < visits; v++) {
      const visitorId = `seed-${d}-${v}`;
      const createdAt = new Date(Date.now() - d * 86400_000 - v * 1800_000);
      const source = rand(SOURCES, d + v);
      events.push({ storeId: store.id, type: "VISIT", visitorId, source, createdAt });
      if (v % 3 !== 2) events.push({ storeId: store.id, type: "PRODUCT_VIEW", visitorId, productId: products[(d + v) % products.length].id, source, createdAt });
      if (v % 4 === 0) events.push({ storeId: store.id, type: "ADD_TO_CART", visitorId, source, createdAt });
      if (v % 7 === 0) events.push({ storeId: store.id, type: "CHECKOUT_START", visitorId, source, createdAt });
    }
  }
  await db.storeEvent.createMany({ data: events });

  // Abandoned carts
  for (const [i, n] of ["Varsha K", "Nandini P", "Sana M"].entries()) {
    const p = products[(i * 4 + 1) % products.length];
    await db.cart.create({
      data: {
        storeId: store.id,
        token: tok(16),
        customerName: n,
        phone: `98400${String(12345 + i * 1111).padStart(5, "0")}`,
        items: [{ productId: p.id, variantId: p.variants[0]?.id ?? null, quantity: 1, name: p.name, variantName: p.variants[0]?.name ?? null }],
        subtotal: p.price,
        updatedAt: new Date(Date.now() - (i + 1) * 5 * 3600_000),
      },
    });
  }

  await db.notification.createMany({
    data: [
      { storeId: store.id, kind: "order", title: `New order #${number} received`, body: "Check it in Orders.", link: "/dashboard/orders?status=PENDING" },
      { storeId: store.id, kind: "low_stock", title: "Only 1 left of Indigo dabu A-line kurta (XL)", body: "Restock soon so buyers don't miss out.", link: "/dashboard/products?filter=low" },
    ],
  });
  await db.billingInvoice.create({ data: { storeId: store.id, plan: "GROWTH", cycle: "MONTHLY", amount: 34900, createdAt: new Date(Date.now() - 9 * 86400_000) } });
  await db.supportTicket.create({
    data: {
      userId: merchant.id,
      storeId: store.id,
      subject: "How do I add size charts?",
      status: "ANSWERED",
      messages: {
        create: [
          { body: "Hi! Where can I add a size chart for my kurtas?", createdAt: new Date(Date.now() - 2 * 86400_000) },
          { body: "Hi Lakshmi! For now, add the chart as the last product photo and mention measurements in the description. A dedicated size-chart field is on our roadmap.", fromStaff: true, createdAt: new Date(Date.now() - 1.8 * 86400_000) },
        ],
      },
    },
  });

  console.log(
    LOCAL
      ? "Seeded. Admin: admin@storehub.local / Admin@12345 · Merchant: demo@storehub.local / Demo@12345 · Store: /s/demo-threads"
      : "Seeded demo store at /s/demo-threads (non-local database: no admin created, demo login disabled with a random password).",
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
