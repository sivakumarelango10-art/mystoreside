"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

export type CartItem = {
  productId: string;
  variantId: string | null;
  quantity: number;
  name: string;
  variantName: string | null;
  price: number;
  imageUrl: string | null;
  slug: string;
};

type Ctx = {
  slug: string;
  items: CartItem[];
  count: number;
  subtotal: number;
  ready: boolean;
  add: (item: CartItem) => void;
  setQty: (productId: string, variantId: string | null, qty: number) => void;
  remove: (productId: string, variantId: string | null) => void;
  replace: (items: CartItem[]) => void;
  clear: () => void;
  token: string;
  visitorId: string;
  source: string;
  syncContact: (c: { customerName?: string; phone?: string; email?: string }) => void;
  /** Slide-out cart */
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  /** Increments on every add, so the header can animate the cart icon. */
  bump: number;
  /** Store-builder preview: no tracking, no server sync. */
  preview: boolean;
};

const CartCtx = createContext<Ctx | null>(null);

function rid() {
  const a = new Uint8Array(16);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
}

function detectSource() {
  const params = new URLSearchParams(location.search);
  const utm = (params.get("utm_source") ?? params.get("ref") ?? "").toLowerCase();
  const ref = document.referrer.toLowerCase();
  const s = `${utm} ${ref}`;
  if (/instagram|\big\b/.test(s)) return "instagram";
  if (/whatsapp|wa\.me|\bwa\b/.test(s)) return "whatsapp";
  if (/facebook|fb\.|\bfb\b/.test(s)) return "facebook";
  if (/google/.test(s)) return "google";
  if (!s.trim() || ref.includes(location.host)) return "direct";
  return "other";
}

export function CartProvider({ slug, children, preview = false }: { slug: string; children: React.ReactNode; preview?: boolean }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bump, setBump] = useState(0);
  const [ready, setReady] = useState(false);
  const [ids, setIds] = useState({ token: "", visitorId: "", source: "direct" });
  const contact = useRef<{ customerName?: string; phone?: string; email?: string }>({});
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      setItems(JSON.parse(localStorage.getItem(`sh_cart_${slug}`) ?? "[]"));
    } catch {
      setItems([]);
    }
    let token = localStorage.getItem(`sh_ct_${slug}`);
    if (!token) localStorage.setItem(`sh_ct_${slug}`, (token = rid()));
    let visitorId = localStorage.getItem("sh_vid");
    if (!visitorId) localStorage.setItem("sh_vid", (visitorId = rid()));
    let source = sessionStorage.getItem(`sh_src_${slug}`);
    if (!source) sessionStorage.setItem(`sh_src_${slug}`, (source = detectSource()));
    setIds({ token, visitorId, source });
    setReady(true);
  }, [slug]);

  const sync = useCallback(
    (next: CartItem[]) => {
      if (!ids.token || preview) return;
      if (syncTimer.current) clearTimeout(syncTimer.current);
      syncTimer.current = setTimeout(() => {
        fetch(`/api/public/${slug}/cart`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: ids.token,
            items: next.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
            ...contact.current,
          }),
          keepalive: true,
        }).catch(() => {});
      }, 800);
    },
    [slug, ids.token, preview],
  );

  const commit = useCallback(
    (next: CartItem[]) => {
      setItems(next);
      localStorage.setItem(`sh_cart_${slug}`, JSON.stringify(next));
      sync(next);
    },
    [slug, sync],
  );

  const value = useMemo<Ctx>(() => {
    const same = (a: CartItem, p: string, v: string | null) => a.productId === p && (a.variantId ?? null) === (v ?? null);
    return {
      slug,
      items,
      ready,
      count: items.reduce((s, i) => s + i.quantity, 0),
      subtotal: items.reduce((s, i) => s + i.price * i.quantity, 0),
      ...ids,
      drawerOpen,
      setDrawerOpen,
      bump,
      preview,
      add: (item) => {
        setBump((b) => b + 1);
        const hit = items.find((i) => same(i, item.productId, item.variantId));
        commit(hit ? items.map((i) => (same(i, item.productId, item.variantId) ? { ...i, quantity: Math.min(99, i.quantity + item.quantity) } : i)) : [...items, item]);
      },
      setQty: (p, v, q) => commit(q <= 0 ? items.filter((i) => !same(i, p, v)) : items.map((i) => (same(i, p, v) ? { ...i, quantity: Math.min(99, q) } : i))),
      remove: (p, v) => commit(items.filter((i) => !same(i, p, v))),
      replace: (next) => commit(next),
      clear: () => {
        setItems([]);
        localStorage.removeItem(`sh_cart_${slug}`);
        localStorage.setItem(`sh_ct_${slug}`, rid()); // fresh token for the next cart
      },
      syncContact: (c) => {
        contact.current = { ...contact.current, ...c };
        sync(items);
      },
    };
  }, [items, ready, ids, slug, commit, sync, drawerOpen, bump, preview]);

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart() {
  const c = useContext(CartCtx);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
}

export function track(slug: string, type: "VISIT" | "PRODUCT_VIEW" | "ADD_TO_CART" | "CHECKOUT_START", visitorId: string, source: string, productId?: string) {
  if (!visitorId) return;
  fetch(`/api/public/${slug}/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type, visitorId, source, productId }),
    keepalive: true,
  }).catch(() => {});
}

/** Records one VISIT per browser session per store. */
export function VisitTracker() {
  const { slug, visitorId, source, ready, preview } = useCart();
  useEffect(() => {
    if (!ready || preview || sessionStorage.getItem(`sh_v_${slug}`)) return;
    sessionStorage.setItem(`sh_v_${slug}`, "1");
    track(slug, "VISIT", visitorId, source);
  }, [ready, slug, visitorId, source, preview]);
  return null;
}

export function ProductViewTracker({ productId }: { productId: string }) {
  const { slug, visitorId, source, ready } = useCart();
  useEffect(() => {
    if (ready) track(slug, "PRODUCT_VIEW", visitorId, source, productId);
  }, [ready, slug, visitorId, source, productId]);
  return null;
}
