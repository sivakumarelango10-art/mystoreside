import { sectionSchema, themeSchema, type Theme, type ThemeInput } from "./schema";

/** Starting points merchants pick in the builder. Each is a complete, valid theme. */
export type TemplateDef = { key: string; name: string; blurb: string; theme: ThemeInput };

const s = <T extends object>(id: string, type: string, extra: T = {} as T) => ({ id, type, ...extra }) as never;

export const TEMPLATES: TemplateDef[] = [
  {
    key: "classic",
    name: "Classic",
    blurb: "Warm serif headings and soft neutrals. Works for almost any shop.",
    theme: {
      template: "classic",
      colors: { primary: "#C2470A", accent: "#1F3B2D", background: "#FFFFFF", surface: "#F6F3EE", text: "#1A1A1A" },
      fonts: { heading: "fraunces", body: "inter" },
      shape: { radius: "md", buttons: "pill" },
      listing: { cardStyle: "clean", ratio: "portrait", columnsDesktop: 4, columnsMobile: 2 },
      sections: [s("hero", "slideshow"), s("feat", "featured"), s("cats", "categories"), s("all", "catalog"), s("wa", "whatsapp")],
    },
  },
  {
    key: "bazaar",
    name: "Bazaar",
    blurb: "Marigold and vermilion with a scrolling ticker. Made for festive drops.",
    theme: {
      template: "bazaar",
      colors: { primary: "#D9480F", accent: "#7A1F3D", background: "#FFF9EF", surface: "#FFEBC7", text: "#2B1608" },
      fonts: { heading: "yeseva", body: "nunito" },
      shape: { radius: "lg", buttons: "pill" },
      background: { style: "dots" },
      announcement: { enabled: true, text: "Festive sale is live: extra 15% off with code UTSAV15", scroll: true },
      listing: { cardStyle: "framed", ratio: "portrait", columnsDesktop: 4, columnsMobile: 2 },
      sections: [
        s("hero", "hero", { heading: "The festive edit", subheading: "Zari, bandhani and block prints in fresh colours.", layout: "split", height: "lg" }),
        s("tick", "marquee", { items: ["Ships in 48 hours", "COD across India", "Handpicked weaves", "Gift wrapping on request"] }),
        s("cd", "countdown", { heading: "Utsav sale ends in", couponCode: "UTSAV15" }),
        s("feat", "featured", { title: "Flying off the shelves" }),
        s("cats", "categories", { style: "circles" }),
        s("all", "catalog"),
        s("love", "testimonials"),
      ],
    },
  },
  {
    key: "atelier",
    name: "Atelier",
    blurb: "Ivory, ink and generous white space. Quiet luxury for premium pieces.",
    theme: {
      template: "atelier",
      colors: { primary: "#1C1C1C", accent: "#8A6A3B", background: "#FBFAF7", surface: "#F1EEE7", text: "#1C1C1C" },
      fonts: { heading: "cormorant", body: "manrope" },
      shape: { radius: "none", buttons: "outline" },
      header: { layout: "center" },
      listing: { cardStyle: "clean", ratio: "portrait", columnsDesktop: 3, columnsMobile: 2 },
      product: { gallery: "stack" },
      sections: [
        s("hero", "hero", { heading: "Made slowly. Worn for years.", subheading: "A small collection, released in limited runs.", layout: "center", height: "full", align: "center", overlay: 25 }),
        s("story", "richtext", { heading: "The atelier", align: "center" }),
        s("feat", "featured", { title: "This season", layout: "grid", limit: 6 }),
        s("all", "catalog", { title: "The collection" }),
        s("faq", "faq"),
      ],
    },
  },
  {
    key: "studio",
    name: "Studio",
    blurb: "Loud type, electric colour and hard edges. For streetwear and art prints.",
    theme: {
      template: "studio",
      colors: { primary: "#3A2BFF", accent: "#FF4F79", background: "#FFFFFF", surface: "#EEF0FF", text: "#0D0D12" },
      fonts: { heading: "unbounded", body: "dm-sans" },
      shape: { radius: "sm", buttons: "solid" },
      background: { style: "grain" },
      listing: { cardStyle: "overlay", ratio: "square", columnsDesktop: 3, columnsMobile: 2 },
      product: { gallery: "grid" },
      sections: [
        s("hero", "hero", { heading: "Drop 07 is out", subheading: "Limited pieces. Once they're gone, they're gone.", layout: "overlay", height: "full" }),
        s("tick", "marquee", { items: ["Drop 07", "Limited run", "No restocks", "Ships worldwide soon"], speed: "fast" }),
        s("feat", "featured", { title: "Just dropped", source: "newest", layout: "grid", limit: 6 }),
        s("promo", "promo", { tone: "primary", heading: "Members get first dibs", body: "Message us on WhatsApp to get early access to every drop." }),
        s("all", "catalog"),
      ],
    },
  },
  {
    key: "fresh",
    name: "Fresh",
    blurb: "Leafy greens, rounded shapes and friendly type. Ideal for food and bakes.",
    theme: {
      template: "fresh",
      colors: { primary: "#2F9E44", accent: "#F08C00", background: "#FFFFFF", surface: "#EBFBEE", text: "#13261A" },
      fonts: { heading: "young-serif", body: "nunito" },
      shape: { radius: "lg", buttons: "pill" },
      listing: { cardStyle: "framed", ratio: "square", columnsDesktop: 4, columnsMobile: 2, quickAdd: true },
      popup: { enabled: true, heading: "First order? Get ₹50 off", body: "Use this code at checkout on orders above ₹499.", couponCode: "HELLO50", delay: 8 },
      sections: [
        s("hero", "hero", { heading: "Baked this morning", subheading: "Small batches, real butter, delivered fresh across the city.", layout: "split", height: "md" }),
        s("cats", "categories", { style: "pills" }),
        s("feat", "featured", { title: "Today's favourites" }),
        s("all", "catalog"),
        s("love", "testimonials", { title: "What our regulars say" }),
        s("wa", "whatsapp", { heading: "Ordering for a party?", body: "Message us for bulk and custom orders." }),
      ],
    },
  },
];

export function templateTheme(key: string): Theme {
  const t = TEMPLATES.find((x) => x.key === key) ?? TEMPLATES[0];
  return themeSchema.parse(structuredClone(t.theme));
}

/** Applies a template's look and layout but keeps the merchant's own words, menu, pop-up and custom CSS. */
export function applyTemplate(current: Theme, key: string): Theme {
  const t = templateTheme(key);
  return { ...t, header: { ...t.header, menu: current.header.menu }, customCss: current.customCss };
}

type StoreLike = {
  themeColor: string;
  accentColor: string;
  fontStyle: string;
  announcement: string | null;
  tagline: string | null;
  name: string;
};

/** Theme for a store that has never opened the builder, derived from its older appearance settings. */
export function defaultThemeFor(store: StoreLike, hasBanners: boolean): Theme {
  const t = templateTheme("classic");
  const hex = (v: string, d: string) => (/^#[0-9a-fA-F]{6}$/.test(v) ? v : d);
  t.colors.primary = hex(store.themeColor, t.colors.primary);
  t.colors.accent = hex(store.accentColor, t.colors.accent);
  t.fonts.heading = store.fontStyle === "modern" ? "bricolage" : store.fontStyle === "playful" ? "young-serif" : "fraunces";
  if (store.announcement) t.announcement = { enabled: true, text: store.announcement, link: "", scroll: false };
  if (!hasBanners) {
    t.sections[0] = sectionSchema.parse({
      id: "hero",
      type: "hero",
      heading: store.name,
      subheading: store.tagline ?? "Handpicked products, shipped across India.",
      layout: "center",
      height: "md",
      align: "center",
    });
  }
  return t;
}
