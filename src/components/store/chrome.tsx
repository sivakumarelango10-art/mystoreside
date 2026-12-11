"use client";

import Link from "next/link";
import { Instagram, Mail, MessageCircle } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { CartProvider, VisitTracker } from "./cart";
import { CartDrawer } from "./cart-drawer";
import { AnnouncementBar, StoreHeader } from "./header";
import { PromoPopup } from "./promo-popup";
import { SaleBar } from "./sale-bar";
import { StoreThemeProvider, useStoreTheme, type PublicStore } from "./theme-context";
import { backgroundStyle, sanitizeCustomCss, themeVars } from "@/lib/theme/css";
import { googleFontsHref } from "@/lib/theme/fonts";
import type { Theme } from "@/lib/theme/schema";
import { whatsappLink } from "@/lib/utils";

/** Everything around a storefront page: theme variables, fonts, header, footer, cart drawer and pop-up. */
export function StoreChrome({
  store,
  theme,
  preview = false,
  popupPreview = false,
  children,
}: {
  store: PublicStore;
  theme: Theme;
  preview?: boolean;
  popupPreview?: boolean;
  children: React.ReactNode;
}) {
  const base = `/s/${store.slug}`;
  return (
    <StoreThemeProvider value={{ theme, store, base, preview }}>
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={googleFontsHref(theme.fonts.heading, theme.fonts.body)} precedence="default" />
      <div
        className="sf flex min-h-dvh flex-col"
        data-buttons={theme.shape.buttons}
        data-bg={theme.background.style}
        data-gradient={theme.colors.gradient.enabled ? "on" : undefined}
        data-hover={theme.motion.hover}
        data-motion={theme.motion.preset}
        style={{ ...themeVars(theme), ...backgroundStyle(theme) }}
        onClickCapture={
          preview
            ? (e) => {
                // In the builder nothing navigates away; buttons (cart, menus) still work.
                const a = (e.target as HTMLElement).closest("a");
                if (a) e.preventDefault();
              }
            : undefined
        }
      >
        <MotionConfig reducedMotion={theme.motion.preset === "none" ? "always" : "user"}>
        <CartProvider slug={store.slug} preview={preview}>
          {!preview && <VisitTracker />}
          <SaleBar />
          <AnnouncementBar />
          <StoreHeader />
          <main className="flex-1">{children}</main>
          <StoreFooter />
          <WhatsAppFloat />
          <CartDrawer />
          <PromoPopup forceOpen={popupPreview} />
        </CartProvider>
        </MotionConfig>
      </div>
      {theme.customCss && <style>{sanitizeCustomCss(theme.customCss)}</style>}
    </StoreThemeProvider>
  );
}

function WhatsAppFloat() {
  const { store } = useStoreTheme();
  if (!store.whatsapp) return null;
  return (
    <motion.a
      href={whatsappLink(store.whatsapp, `Hi ${store.name}! I have a question.`)}
      target="_blank"
      rel="noreferrer"
      initial={{ scale: 0, rotate: -30 }}
      animate={{ scale: 1, rotate: 0 }}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.92 }}
      transition={{ type: "spring", stiffness: 300, damping: 16, delay: 0.8 }}
      className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 grid size-14 transition-[bottom] duration-300 [html[data-sticky-bar]_&]:bottom-24 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_10px_30px_-6px_rgb(37_211_102/0.6)]"
      aria-label="Chat on WhatsApp"
    >
      <MessageCircle className="size-6" />
    </motion.a>
  );
}

function StoreFooter() {
  const { theme, store, base } = useStoreTheme();
  const f = theme.footer;
  const policies = (Object.entries(store.policies) as [keyof PublicStore["policies"], boolean][]).filter(([, v]) => v);
  const label = { returns: "Returns", shipping: "Shipping", privacy: "Privacy", terms: "Terms" } as const;
  return (
    <footer className="sf-accent mt-20">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 pt-14 pb-10 sm:grid-cols-[1.4fr_1fr_1fr] sm:px-6">
        <div>
          <div className="sf-h text-2xl">{store.name}</div>
          {store.tagline && <p className="mt-2 max-w-xs text-sm opacity-80">{store.tagline}</p>}
          <div className="mt-5 flex gap-2.5">
            {store.instagram && <a href={`https://instagram.com/${store.instagram.replace(/^@/, "")}`} target="_blank" rel="noreferrer" aria-label="Instagram" className="rounded-full bg-current/10 p-2.5 transition hover:bg-current/20"><Instagram className="size-4" /></a>}
            {store.whatsapp && <a href={whatsappLink(store.whatsapp, `Hi ${store.name}!`)} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="rounded-full bg-current/10 p-2.5 transition hover:bg-current/20"><MessageCircle className="size-4" /></a>}
            {store.email && <a href={`mailto:${store.email}`} aria-label="Email" className="rounded-full bg-current/10 p-2.5 transition hover:bg-current/20"><Mail className="size-4" /></a>}
          </div>
        </div>
        <div>
          <h3 className="text-sm font-semibold opacity-60">Help</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href={`${base}/track`} className="sf-link">Track your order</Link></li>
            {store.accounts && <li><Link href={`${base}/account`} className="sf-link">Your account</Link></li>}
            {f.showPolicies && policies.map(([k]) => <li key={k}><Link href={`${base}/policy/${k}`} className="sf-link">{label[k]} policy</Link></li>)}
          </ul>
        </div>
        {f.showAbout && store.about && (
          <div>
            <h3 className="text-sm font-semibold opacity-60">About us</h3>
            <p className="mt-3 line-clamp-6 text-sm leading-relaxed opacity-85">{store.about}</p>
          </div>
        )}
      </div>
      <div className="border-t border-current/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-5 text-xs opacity-70 sm:px-6">
          <span>© {new Date().getFullYear()} {store.name}{f.note ? `. ${f.note}` : ""}</span>
          <a href={store.poweredByUrl} className="sf-link">Powered by Storehub, a product of SINC</a>
        </div>
      </div>
    </footer>
  );
}
