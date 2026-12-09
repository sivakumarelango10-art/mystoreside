import {
  AlignLeft, BadgePercent, CircleHelp, GalleryHorizontalEnd, Images, LayoutGrid, LayoutTemplate, MessageCircle, Megaphone,
  MailPlus, PlaySquare, Quote, Shapes, ShieldCheck, Sparkles, Timer, type LucideIcon,
} from "lucide-react";
import type { SectionType } from "@/lib/theme/schema";

export type Field =
  | { kind: "text"; key: string; label: string; placeholder?: string; max?: number }
  | { kind: "textarea"; key: string; label: string; rows?: number; max?: number }
  | { kind: "image"; key: string; label: string; hint?: string }
  | { kind: "link"; key: string; label: string }
  | { kind: "select"; key: string; label: string; options: [string, string][] }
  | { kind: "segmented"; key: string; label: string; options: [string, string][] }
  | { kind: "toggle"; key: string; label: string; hint?: string }
  | { kind: "range"; key: string; label: string; min: number; max: number; step?: number; suffix?: string }
  | { kind: "datetime"; key: string; label: string }
  | { kind: "category"; key: string; label: string }
  | { kind: "strings"; key: string; label: string; itemLabel: string; max: number }
  | { kind: "list"; key: string; label: string; itemLabel: string; max: number; fields: Field[]; blank: Record<string, unknown> };

export type SectionMeta = { label: string; description: string; icon: LucideIcon; fields: Field[]; paid?: boolean; single?: boolean };

const cta: Field[] = [
  { kind: "text", key: "ctaLabel", label: "Button text", max: 30 },
  { kind: "link", key: "ctaLink", label: "Button link" },
];

export const SECTION_META: Record<SectionType, SectionMeta> = {
  hero: {
    label: "Hero banner",
    description: "A big opening image with your headline and a button.",
    icon: LayoutTemplate,
    fields: [
      { kind: "textarea", key: "heading", label: "Headline", rows: 2, max: 120 },
      { kind: "textarea", key: "subheading", label: "Supporting text", rows: 3, max: 240 },
      ...cta,
      { kind: "image", key: "image", label: "Background image", hint: "Wide images work best, at least 1600px across." },
      { kind: "segmented", key: "layout", label: "Layout", options: [["overlay", "Overlay"], ["split", "Split"], ["center", "Centered"]] },
      { kind: "segmented", key: "height", label: "Height", options: [["sm", "S"], ["md", "M"], ["lg", "L"], ["full", "Full"]] },
      { kind: "segmented", key: "align", label: "Text alignment", options: [["left", "Left"], ["center", "Center"]] },
      { kind: "range", key: "overlay", label: "Image darkening", min: 0, max: 80, step: 5, suffix: "%" },
      { kind: "toggle", key: "parallax", label: "Parallax on scroll", hint: "The image drifts slower than the page." },
    ],
  },
  slideshow: {
    label: "Banner slideshow",
    description: "Rotates through the banners you manage under Storefront.",
    icon: GalleryHorizontalEnd,
    fields: [{ kind: "range", key: "autoplay", label: "Seconds per slide", min: 0, max: 15, suffix: "s" }],
  },
  featured: {
    label: "Product shelf",
    description: "A row of hand-picked, newest, popular or category products.",
    icon: Sparkles,
    fields: [
      { kind: "text", key: "title", label: "Title", max: 80 },
      { kind: "select", key: "source", label: "Show", options: [["featured", "Products marked featured"], ["newest", "Newest products"], ["popular", "Most viewed"], ["category", "One category"]] },
      { kind: "category", key: "categoryId", label: "Category" },
      { kind: "range", key: "limit", label: "How many", min: 2, max: 16 },
      { kind: "segmented", key: "layout", label: "Layout", options: [["carousel", "Carousel"], ["grid", "Grid"]] },
    ],
  },
  categories: {
    label: "Categories",
    description: "Lets buyers jump straight to a collection.",
    icon: Shapes,
    fields: [
      { kind: "text", key: "title", label: "Title", max: 80 },
      { kind: "segmented", key: "style", label: "Style", options: [["tiles", "Tiles"], ["circles", "Circles"], ["pills", "Pills"]] },
    ],
  },
  catalog: {
    label: "All products",
    description: "Your full catalogue with sorting and category filters.",
    icon: LayoutGrid,
    single: true,
    fields: [
      { kind: "text", key: "title", label: "Title", max: 80 },
      { kind: "toggle", key: "showSort", label: "Show sort menu" },
      { kind: "toggle", key: "showCategoryFilter", label: "Show category filter" },
    ],
  },
  promo: {
    label: "Promo banner",
    description: "Image and text side by side for a campaign or collection.",
    icon: Megaphone,
    fields: [
      { kind: "text", key: "heading", label: "Heading", max: 120 },
      { kind: "textarea", key: "body", label: "Text", rows: 3, max: 400 },
      ...cta,
      { kind: "image", key: "image", label: "Image" },
      { kind: "segmented", key: "imageSide", label: "Image side", options: [["left", "Left"], ["right", "Right"]] },
      { kind: "segmented", key: "tone", label: "Colour", options: [["primary", "Primary"], ["accent", "Accent"], ["surface", "Light"]] },
    ],
  },
  countdown: {
    label: "Sale countdown",
    description: "A live timer that hides itself when the sale ends.",
    icon: Timer,
    paid: true,
    fields: [
      { kind: "text", key: "heading", label: "Heading", max: 120 },
      { kind: "textarea", key: "body", label: "Text", rows: 2, max: 300 },
      { kind: "datetime", key: "endsAt", label: "Sale ends" },
      { kind: "text", key: "couponCode", label: "Coupon code to show", max: 20, placeholder: "FESTIVE15" },
      ...cta,
    ],
  },
  testimonials: {
    label: "Reviews",
    description: "Quotes from happy buyers, with star ratings.",
    icon: Quote,
    fields: [
      { kind: "text", key: "title", label: "Title", max: 80 },
      {
        kind: "list",
        key: "items",
        label: "Reviews",
        itemLabel: "review",
        max: 12,
        blank: { quote: "", name: "", place: "", rating: 5 },
        fields: [
          { kind: "textarea", key: "quote", label: "Quote", rows: 3, max: 400 },
          { kind: "text", key: "name", label: "Name", max: 60 },
          { kind: "text", key: "place", label: "City", max: 60 },
          { kind: "range", key: "rating", label: "Stars", min: 1, max: 5 },
        ],
      },
    ],
  },
  marquee: {
    label: "Scrolling ticker",
    description: "Big moving text for offers and promises.",
    icon: BadgePercent,
    fields: [
      { kind: "strings", key: "items", label: "Phrases", itemLabel: "phrase", max: 10 },
      { kind: "segmented", key: "speed", label: "Speed", options: [["slow", "Slow"], ["normal", "Normal"], ["fast", "Fast"]] },
    ],
  },
  gallery: {
    label: "Image gallery",
    description: "A photo wall for lookbooks, behind-the-scenes or Instagram posts.",
    icon: Images,
    fields: [
      { kind: "text", key: "title", label: "Title", max: 80 },
      { kind: "range", key: "columns", label: "Columns on desktop", min: 2, max: 4 },
      {
        kind: "list",
        key: "images",
        label: "Images",
        itemLabel: "image",
        max: 12,
        blank: { url: "", link: "" },
        fields: [
          { kind: "image", key: "url", label: "Image" },
          { kind: "link", key: "link", label: "Link (optional)" },
        ],
      },
    ],
  },
  richtext: {
    label: "Text block",
    description: "Your story, a note from the maker or any longer text.",
    icon: AlignLeft,
    fields: [
      { kind: "text", key: "heading", label: "Heading", max: 120 },
      { kind: "textarea", key: "body", label: "Text", rows: 7, max: 2000 },
      { kind: "segmented", key: "align", label: "Alignment", options: [["left", "Left"], ["center", "Center"]] },
    ],
  },
  whatsapp: {
    label: "WhatsApp banner",
    description: "Invites buyers to message you before they order.",
    icon: MessageCircle,
    fields: [
      { kind: "text", key: "heading", label: "Heading", max: 120 },
      { kind: "textarea", key: "body", label: "Text", rows: 2, max: 300 },
      { kind: "text", key: "ctaLabel", label: "Button text", max: 30 },
    ],
  },
  faq: {
    label: "Questions",
    description: "Answers to what buyers always ask about delivery, sizes and returns.",
    icon: CircleHelp,
    fields: [
      { kind: "text", key: "title", label: "Title", max: 80 },
      {
        kind: "list",
        key: "items",
        label: "Questions",
        itemLabel: "question",
        max: 12,
        blank: { q: "", a: "" },
        fields: [
          { kind: "text", key: "q", label: "Question", max: 160 },
          { kind: "textarea", key: "a", label: "Answer", rows: 3, max: 600 },
        ],
      },
    ],
  },
  video: {
    label: "Video",
    description: "A YouTube, Vimeo or MP4 video, such as a product demo or a behind-the-scenes reel.",
    icon: PlaySquare,
    fields: [
      { kind: "text", key: "title", label: "Title (optional)", max: 80 },
      { kind: "textarea", key: "body", label: "Text (optional)", rows: 2, max: 240 },
      { kind: "text", key: "url", label: "Video link", placeholder: "https://youtu.be/…", max: 500 },
      { kind: "image", key: "poster", label: "Cover image", hint: "Shown before the video plays. YouTube links use their own cover if you leave this empty." },
      { kind: "segmented", key: "aspect", label: "Shape", options: [["16:9", "Wide"], ["9:16", "Reel"], ["1:1", "Square"], ["4:5", "Portrait"]] },
      { kind: "segmented", key: "width", label: "Width", options: [["contained", "Contained"], ["full", "Full width"]] },
      { kind: "toggle", key: "autoplay", label: "Autoplay muted, on loop", hint: "Only for MP4 links. YouTube and Vimeo play when tapped." },
    ],
  },
  newsletter: {
    label: "Newsletter sign-up",
    description: "Collects emails for launches and offers. Sign-ups appear under Subscribers.",
    icon: MailPlus,
    single: true,
    fields: [
      { kind: "text", key: "heading", label: "Heading", max: 120 },
      { kind: "textarea", key: "body", label: "Text", rows: 2, max: 300 },
      { kind: "text", key: "ctaLabel", label: "Button text", max: 30 },
      { kind: "text", key: "success", label: "Thank-you message", max: 160 },
      { kind: "segmented", key: "style", label: "Style", options: [["card", "Card"], ["band", "Colour band"], ["minimal", "Minimal"]] },
    ],
  },
  trust: {
    label: "Trust badges",
    description: "Delivery, payment and return promises that reassure first-time buyers.",
    icon: ShieldCheck,
    fields: [
      { kind: "text", key: "title", label: "Title (optional)", max: 80 },
      { kind: "segmented", key: "style", label: "Style", options: [["row", "Row"], ["cards", "Cards"]] },
      {
        kind: "list",
        key: "items",
        label: "Badges",
        itemLabel: "badge",
        max: 6,
        blank: { icon: "star", title: "", text: "" },
        fields: [
          { kind: "select", key: "icon", label: "Icon", options: [["truck", "Delivery truck"], ["cash", "Cash"], ["refresh", "Returns"], ["shield", "Secure"], ["leaf", "Natural"], ["gift", "Gift"], ["star", "Star"], ["phone", "Support"]] },
          { kind: "text", key: "title", label: "Title", max: 60 },
          { kind: "text", key: "text", label: "Text", max: 140 },
        ],
      },
    ],
  },
};

export const SECTION_ORDER: SectionType[] = ["hero", "slideshow", "featured", "categories", "catalog", "promo", "countdown", "video", "marquee", "testimonials", "trust", "gallery", "richtext", "faq", "newsletter", "whatsapp"];

/** A short label for a section in the list, from its own content where possible. */
export function sectionTitle(s: { type: SectionType } & Record<string, unknown>) {
  const own = (s.title ?? s.heading) as string | undefined;
  return own?.trim() || SECTION_META[s.type].label;
}

