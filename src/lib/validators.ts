import { z } from "zod";

const trimmed = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

export const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "").replace(/^0(?=\d{10}$)/, ""))
  .refine((v) => /^[6-9]\d{9}$/.test(v), "Enter a valid 10-digit mobile number");

export const optionalPhone = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v ? v.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "") : null))
  .refine((v) => v === null || /^\d{10}$/.test(v), "Enter a valid 10-digit mobile number");

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(128)
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), "Use letters and at least one number");

export const signupSchema = z.object({
  name: trimmed(80).min(2, "Enter your name"),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: passwordSchema,
  acceptTerms: z.literal(true, { errorMap: () => ({ message: "Please accept the Terms and Privacy Policy to continue" }) }),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password").max(128),
});

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "At least 3 characters")
  .max(40, "At most 40 characters")
  .regex(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/, "Use lowercase letters, numbers and dashes");

export const createStoreSchema = z.object({
  name: trimmed(60).min(2, "Enter a store name"),
  slug: slugSchema,
  niche: optionalText(40),
  whatsapp: optionalPhone,
});

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #E8590C");
// Images must be our own uploads or https (Vercel Blob / CDN) — no data:, http: or other schemes.
const url = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || v.startsWith("/uploads/") || v.startsWith("https://"), "Use an uploaded image.");

export const storeSettingsSchema = z
  .object({
    name: trimmed(60).min(2),
    tagline: optionalText(120),
    about: optionalText(2000),
    logoUrl: optionalText(500),
    themeColor: hex,
    accentColor: hex,
    fontStyle: z.enum(["modern", "classic", "playful"]),
    layout: z.enum(["grid", "list"]),
    announcement: optionalText(160),
    whatsapp: optionalPhone,
    email: z.string().trim().email().optional().nullable().or(z.literal("")).transform((v) => v || null),
    instagram: optionalText(60),
    facebook: optionalText(120),
    seoTitle: optionalText(70),
    seoDescription: optionalText(170),
    returnPolicy: optionalText(5000),
    privacyPolicy: optionalText(5000),
    termsPolicy: optionalText(5000),
    shippingPolicy: optionalText(5000),
  })
  .partial();

export const paymentSettingsSchema = z.object({
  upiEnabled: z.boolean(),
  upiId: z
    .string()
    .trim()
    .max(60)
    .optional()
    .nullable()
    .transform((v) => v || null)
    .refine((v) => v === null || /^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(v), "Enter a valid UPI ID like name@okbank"),
  upiName: optionalText(60),
  codEnabled: z.boolean(),
  razorpayEnabled: z.boolean(),
  razorpayKeyId: optionalText(60),
  razorpayKeySecret: z.string().trim().max(120).optional(), // blank = keep existing
  razorpayWebhookSecret: z.string().trim().max(120).optional(),
});

export const shippingSettingsSchema = z.object({
  shippingMode: z.enum(["FREE", "FLAT", "WEIGHT"]),
  flatShippingFee: z.number().int().min(0).max(10_000_00),
  freeShippingAbove: z.number().int().min(0).max(100_000_00).nullable(),
  slabs: z
    .array(z.object({ upToGrams: z.number().int().min(1).max(100_000), fee: z.number().int().min(0).max(10_000_00) }))
    .max(20),
  shipFromName: optionalText(80),
  shipFromPhone: optionalPhone,
  shipFromLine1: optionalText(120),
  shipFromLine2: optionalText(120),
  shipFromCity: optionalText(60),
  shipFromState: optionalText(60),
  shipFromPincode: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => v || null)
    .refine((v) => v === null || /^\d{6}$/.test(v), "Pincode must be 6 digits"),
  gstin: optionalText(15),
});

export const productSchema = z.object({
  name: trimmed(120).min(2, "Enter a product name"),
  description: optionalText(5000),
  price: z.number().int().min(100, "Price must be at least ₹1").max(10_000_000_00),
  compareAtPrice: z.number().int().min(0).max(10_000_000_00).nullable().optional(),
  costPrice: z.number().int().min(0).max(10_000_000_00).nullable().optional(),
  sku: optionalText(60),
  stock: z.number().int().min(0).max(1_000_000),
  trackStock: z.boolean().default(true),
  lowStockThreshold: z.number().int().min(0).max(10_000).default(3),
  weightGrams: z.number().int().min(0).max(100_000).default(250),
  /** Basis points; null uses the store's default GST rate. */
  taxRate: z.number().int().min(0).max(4000).nullable().optional(),
  hsnCode: z.string().trim().regex(/^(\d{4}|\d{6}|\d{8})?$/, "HSN codes are 4, 6 or 8 digits").max(8).nullable().optional(),
  seoTitle: z.string().trim().max(70).nullable().optional(),
  seoDescription: z.string().trim().max(170).nullable().optional(),
  status: z.enum(["ACTIVE", "DRAFT"]).default("ACTIVE"),
  featured: z.boolean().default(false),
  categoryId: z.string().nullable().optional(),
  images: z.array(z.string().trim().min(1).max(500).pipe(url)).max(12).default([]),
  optionName: optionalText(30),
  variants: z
    .array(
      z.object({
        id: z.string().optional(),
        name: trimmed(60).min(1),
        price: z.number().int().min(100).nullable().optional(),
        stock: z.number().int().min(0).max(1_000_000),
        sku: optionalText(60),
      }),
    )
    .max(50)
    .default([]),
});

export const categorySchema = z.object({
  name: trimmed(50).min(1, "Enter a name"),
  imageUrl: optionalText(500),
});

export const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .min(3)
      .max(20)
      .regex(/^[A-Z0-9_-]+$/, "Letters, numbers, - and _ only"),
    type: z.enum(["PERCENT", "FLAT"]),
    value: z.number().int().min(1),
    minOrder: z.number().int().min(0).default(0),
    maxDiscount: z.number().int().min(0).nullable().optional(),
    usageLimit: z.number().int().min(1).nullable().optional(),
    expiresAt: z.string().nullable().optional(),
    active: z.boolean().default(true),
  })
  .refine((c) => c.type !== "PERCENT" || c.value <= 90, { message: "Percent discount can be at most 90", path: ["value"] });

export const bannerSchema = z.object({
  title: trimmed(80).min(1),
  subtitle: optionalText(160),
  imageUrl: optionalText(500),
  ctaLabel: optionalText(30),
  ctaUrl: optionalText(300),
  active: z.boolean().default(true),
});

export const cartLineSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().nullable().optional(),
  quantity: z.number().int().min(1).max(99),
});

export const checkoutSchema = z.object({
  items: z.array(cartLineSchema).min(1, "Your cart is empty").max(50),
  customerName: trimmed(80).min(2, "Enter your full name"),
  phone: phoneSchema,
  email: z.string().trim().email().optional().nullable().or(z.literal("")).transform((v) => v || null),
  addressLine1: trimmed(160).min(5, "Enter your house / street"),
  addressLine2: optionalText(160),
  city: trimmed(60).min(2, "Enter your city"),
  state: trimmed(60).min(2, "Enter your state"),
  pincode: z.string().trim().regex(/^\d{6}$/, "Pincode must be 6 digits"),
  note: optionalText(300),
  couponCode: z.string().trim().toUpperCase().max(20).optional().nullable(),
  paymentMethod: z.enum(["UPI", "RAZORPAY", "COD"]),
  cartToken: z.string().max(64).optional(),
  source: z.string().max(20).optional(),
});

export const orderUpdateSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"]).optional(),
  paymentStatus: z.enum(["UNPAID", "AWAITING_CONFIRMATION", "PAID", "FAILED", "REFUNDED"]).optional(),
  trackingCarrier: optionalText(60),
  trackingNumber: optionalText(60),
  trackingUrl: optionalText(300),
  note: optionalText(500),
});
