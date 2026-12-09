import { z } from "zod";
import { BODY_FONTS, HEADING_FONTS } from "./fonts";

/**
 * A storefront theme: global design + an ordered list of homepage sections.
 * Every field has a default so older saved themes keep parsing as the schema grows.
 * Safe to import on the client (no server-only code).
 */

const color = (d: string) => z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #E8590C").default(d);
const text = (max: number, d = "") => z.string().trim().max(max).default(d);
/** Our uploads, Vercel Blob or any https image. */
const image = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || v.startsWith("/uploads/") || v.startsWith("https://"), "Pick an image from your media library")
  .default("");
/** Internal paths, anchors, query strings or https links only. */
const link = (d = "") =>
  z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === "" || /^(\/|#|\?)/.test(v) || v.startsWith("https://"), "Links must start with /, #, ? or https://")
    .default(d);
const bool = (d: boolean) => z.boolean().default(d);
const int = (min: number, max: number, d: number) => z.number().int().min(min).max(max).default(d);

/** https links to YouTube, Vimeo or a video file (mp4/webm). */
const videoUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || v.startsWith("https://") || v.startsWith("/uploads/"), "Paste an https:// video link")
  .default("");

/** Entrance animations. "subtle" is each section's own built-in motion; "none" turns motion off. */
export const MOTION_PRESETS = ["subtle", "fade", "rise", "zoom", "slide-left", "slide-right", "blur", "tilt", "curtain", "float", "none"] as const;
export type MotionPreset = (typeof MOTION_PRESETS)[number];

const base = {
  id: z.string().min(1).max(40),
  /** Overrides the store-wide entrance animation for this section. */
  animation: z.enum(["inherit", ...MOTION_PRESETS]).default("inherit"),
  hidden: bool(false),
  showOn: z.object({ desktop: bool(true), mobile: bool(true) }).default({}),
  /** Space above the section. */
  spacing: z.enum(["none", "sm", "md", "lg"]).default("md"),
};

export const heroSection = z.object({
  ...base,
  type: z.literal("hero"),
  heading: text(120, "New season, made by hand"),
  subheading: text(240, "Small-batch pieces, packed with care and shipped across India."),
  ctaLabel: text(30, "Shop now"),
  ctaLink: link("#products"),
  image,
  layout: z.enum(["overlay", "split", "center"]).default("overlay"),
  height: z.enum(["sm", "md", "lg", "full"]).default("lg"),
  align: z.enum(["left", "center"]).default("left"),
  overlay: int(0, 80, 35),
  parallax: bool(true),
});

export const slideshowSection = z.object({
  ...base,
  type: z.literal("slideshow"),
  autoplay: int(0, 15, 6),
});

export const featuredSection = z.object({
  ...base,
  type: z.literal("featured"),
  title: text(80, "Bestsellers"),
  source: z.enum(["featured", "newest", "popular", "category"]).default("featured"),
  categoryId: z.string().max(40).default(""),
  limit: int(2, 16, 8),
  layout: z.enum(["grid", "carousel"]).default("carousel"),
});

export const categoriesSection = z.object({
  ...base,
  type: z.literal("categories"),
  title: text(80, "Shop by category"),
  style: z.enum(["tiles", "circles", "pills"]).default("tiles"),
});

export const catalogSection = z.object({
  ...base,
  type: z.literal("catalog"),
  title: text(80, "Shop all"),
  showSort: bool(true),
  showCategoryFilter: bool(true),
});

export const promoSection = z.object({
  ...base,
  type: z.literal("promo"),
  heading: text(120, "Festive edit is live"),
  body: text(400, "Handpicked pieces for the season, ready to ship this week."),
  image,
  ctaLabel: text(30, "Explore"),
  ctaLink: link("#products"),
  imageSide: z.enum(["left", "right"]).default("right"),
  tone: z.enum(["primary", "accent", "surface"]).default("accent"),
});

export const countdownSection = z.object({
  ...base,
  type: z.literal("countdown"),
  heading: text(120, "Sale ends soon"),
  body: text(300, "Extra 15% off sitewide. Use the code at checkout."),
  endsAt: z.string().max(40).default(""),
  couponCode: text(20, ""),
  ctaLabel: text(30, "Shop the sale"),
  ctaLink: link("#products"),
});

export const testimonialsSection = z.object({
  ...base,
  type: z.literal("testimonials"),
  title: text(80, "Loved by our buyers"),
  items: z
    .array(z.object({ quote: text(400), name: text(60), place: text(60), rating: int(1, 5, 5) }))
    .max(12)
    .default([
      { quote: "The fabric is even better in person. Packed beautifully, reached in 3 days.", name: "Ananya", place: "Bengaluru", rating: 5 },
      { quote: "Ordered on WhatsApp, paid by UPI, done in two minutes. Will order again.", name: "Priya", place: "Pune", rating: 5 },
      { quote: "Exactly like the photos and the seller replied to every question.", name: "Meera", place: "Kochi", rating: 5 },
    ]),
});

export const marqueeSection = z.object({
  ...base,
  type: z.literal("marquee"),
  items: z.array(text(60)).max(10).default(["Free shipping above ₹999", "Cash on delivery", "Handmade in India", "Easy returns"]),
  speed: z.enum(["slow", "normal", "fast"]).default("normal"),
});

export const gallerySection = z.object({
  ...base,
  type: z.literal("gallery"),
  title: text(80, "From our studio"),
  images: z.array(z.object({ url: image, link: link() })).max(12).default([]),
  columns: int(2, 4, 3),
});

export const richtextSection = z.object({
  ...base,
  type: z.literal("richtext"),
  heading: text(120, "Our story"),
  body: text(2000, "We started with ten pieces and a lot of hope. Today we work with makers across India and pack every order ourselves."),
  align: z.enum(["left", "center"]).default("center"),
});

export const whatsappSection = z.object({
  ...base,
  type: z.literal("whatsapp"),
  heading: text(120, "Questions? Chat with us"),
  body: text(300, "Ask about sizes, colours or delivery. We usually reply within an hour."),
  ctaLabel: text(30, "Chat on WhatsApp"),
});

export const faqSection = z.object({
  ...base,
  type: z.literal("faq"),
  title: text(80, "Good to know"),
  items: z
    .array(z.object({ q: text(160), a: text(600) }))
    .max(12)
    .default([
      { q: "How long does delivery take?", a: "Orders ship in 1 to 2 days and reach you in 3 to 7 working days." },
      { q: "Do you offer cash on delivery?", a: "Yes, across India." },
      { q: "Can I return an item?", a: "Message us within 48 hours of delivery and we'll sort it out." },
    ]),
});

export const videoSection = z.object({
  ...base,
  type: z.literal("video"),
  title: text(80, ""),
  body: text(240, ""),
  url: videoUrl,
  poster: image,
  aspect: z.enum(["16:9", "9:16", "1:1", "4:5"]).default("16:9"),
  width: z.enum(["contained", "full"]).default("contained"),
  autoplay: bool(false),
});

export const newsletterSection = z.object({
  ...base,
  type: z.literal("newsletter"),
  heading: text(120, "First to know about new drops"),
  body: text(300, "Join our list for launches and members-only offers. No spam, unsubscribe anytime."),
  ctaLabel: text(30, "Subscribe"),
  success: text(160, "You're on the list. Watch your inbox for our next drop."),
  style: z.enum(["card", "band", "minimal"]).default("card"),
});

const BADGE_ICONS = ["truck", "shield", "refresh", "cash", "leaf", "gift", "star", "phone"] as const;
export type BadgeIcon = (typeof BADGE_ICONS)[number];

export const trustSection = z.object({
  ...base,
  type: z.literal("trust"),
  title: text(80, ""),
  items: z
    .array(z.object({ icon: z.enum(BADGE_ICONS).default("star"), title: text(60), text: text(140) }))
    .max(6)
    .default([
      { icon: "truck", title: "Ships in 48 hours", text: "Packed with care and tracked to your door." },
      { icon: "cash", title: "Cash on delivery", text: "Pay when it arrives, anywhere in India." },
      { icon: "refresh", title: "Easy returns", text: "Message us within 48 hours of delivery." },
      { icon: "shield", title: "Secure UPI payments", text: "Pay straight to the seller, no middlemen." },
    ]),
  style: z.enum(["row", "cards"]).default("row"),
});

export const sectionSchema = z.discriminatedUnion("type", [
  heroSection,
  slideshowSection,
  featuredSection,
  categoriesSection,
  catalogSection,
  promoSection,
  countdownSection,
  testimonialsSection,
  marqueeSection,
  gallerySection,
  richtextSection,
  whatsappSection,
  faqSection,
  videoSection,
  newsletterSection,
  trustSection,
]);

export type Section = z.infer<typeof sectionSchema>;
export type SectionType = Section["type"];

const fontKey = (list: readonly { key: string }[], d: string) =>
  z.string().refine((v) => list.some((f) => f.key === v), "Unknown font").default(d);

export const themeSchema = z.object({
  version: z.literal(1).default(1),
  template: z.string().max(40).default("classic"),
  colors: z
    .object({
      primary: color("#C2470A"),
      accent: color("#1F3B2D"),
      background: color("#FFFFFF"),
      surface: color("#F6F3EE"),
      text: color("#1A1A1A"),
      /** Optional two-colour gradient for buttons and primary-coloured blocks. */
      gradient: z
        .object({ enabled: bool(false), from: color("#C2470A"), to: color("#E8590C"), angle: int(0, 360, 135) })
        .default({}),
    })
    .default({}),
  /** Palettes the merchant saved to come back to. */
  palettes: z
    .array(z.object({ name: text(40, "My palette"), primary: color("#C2470A"), accent: color("#1F3B2D"), background: color("#FFFFFF"), surface: color("#F6F3EE"), text: color("#1A1A1A") }))
    .max(12)
    .default([]),
  fonts: z
    .object({
      heading: fontKey(HEADING_FONTS, "fraunces"),
      body: fontKey(BODY_FONTS, "inter"),
      headingWeight: z.enum(["light", "heavy"]).default("heavy"),
      headingCase: z.enum(["normal", "upper"]).default("normal"),
      headingTracking: z.enum(["tight", "normal", "wide"]).default("tight"),
      headingSize: z.enum(["sm", "md", "lg", "xl"]).default("md"),
      bodyLeading: z.enum(["snug", "normal", "relaxed"]).default("normal"),
      buttonFont: z.enum(["body", "heading"]).default("body"),
      buttonCase: z.enum(["normal", "upper"]).default("normal"),
    })
    .default({}),
  motion: z
    .object({
      preset: z.enum(MOTION_PRESETS).default("subtle"),
      speed: z.enum(["slow", "normal", "fast"]).default("normal"),
      hover: z.enum(["lift", "zoom", "glow", "none"]).default("lift"),
    })
    .default({}),
  shape: z
    .object({
      radius: z.enum(["none", "sm", "md", "lg"]).default("md"),
      buttons: z.enum(["solid", "outline", "pill"]).default("pill"),
    })
    .default({}),
  background: z
    .object({
      style: z.enum(["plain", "dots", "grain", "image"]).default("plain"),
      image,
    })
    .default({}),
  announcement: z
    .object({ enabled: bool(false), text: text(140), link: link(), scroll: bool(false) })
    .default({}),
  header: z
    .object({
      layout: z.enum(["left", "center"]).default("left"),
      sticky: bool(true),
      showSearch: bool(true),
      menu: z.array(z.object({ label: text(30), link: link() })).max(8).default([]),
    })
    .default({}),
  footer: z
    .object({ showAbout: bool(true), showPolicies: bool(true), note: text(200) })
    .default({}),
  listing: z
    .object({
      cardStyle: z.enum(["clean", "framed", "overlay"]).default("clean"),
      ratio: z.enum(["square", "portrait", "landscape"]).default("portrait"),
      columnsDesktop: int(2, 5, 4),
      columnsMobile: int(1, 2, 2),
      quickAdd: bool(true),
      hoverSwap: bool(true),
    })
    .default({}),
  product: z
    .object({
      gallery: z.enum(["thumbs", "grid", "stack"]).default("thumbs"),
      zoom: bool(true),
      stickyBar: bool(true),
      showRelated: bool(true),
    })
    .default({}),
  popup: z
    .object({
      enabled: bool(false),
      heading: text(80, "Get 10% off your first order"),
      body: text(240, "Use this code at checkout."),
      image,
      couponCode: text(20, ""),
      ctaLabel: text(30, "Start shopping"),
      delay: int(0, 60, 6),
      frequency: z.enum(["once", "session", "always"]).default("once"),
    })
    .default({}),
  /** Browser-tab icon for the storefront. Square image, falls back to the store logo. */
  favicon: image,
  customCss: z.string().max(20000).default(""),
  sections: z.array(sectionSchema).max(30).default([]),
});

export type Theme = z.infer<typeof themeSchema>;
export type ThemeInput = z.input<typeof themeSchema>;

/** Parses untrusted JSON into a valid theme, or null. */
export function parseTheme(value: unknown): Theme | null {
  const r = themeSchema.safeParse(value);
  return r.success ? r.data : null;
}

/** Fills defaults for a brand-new section of the given type. */
export function newSection(type: SectionType, id: string): Section {
  return sectionSchema.parse({ id, type });
}
