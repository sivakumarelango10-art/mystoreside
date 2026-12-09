"use client";

import { createContext, useContext } from "react";
import type { Theme } from "@/lib/theme/schema";

export type PublicStore = {
  id: string;
  slug: string;
  name: string;
  logoUrl: string | null;
  tagline: string | null;
  about: string | null;
  whatsapp: string | null;
  instagram: string | null;
  email: string | null;
  policies: { returns: boolean; shipping: boolean; privacy: boolean; terms: boolean };
  poweredByUrl: string;
};

type Ctx = { theme: Theme; store: PublicStore; base: string; preview: boolean };

const StoreThemeCtx = createContext<Ctx | null>(null);

export function StoreThemeProvider({ value, children }: { value: Ctx; children: React.ReactNode }) {
  return <StoreThemeCtx.Provider value={value}>{children}</StoreThemeCtx.Provider>;
}

export function useStoreTheme() {
  const c = useContext(StoreThemeCtx);
  if (!c) throw new Error("useStoreTheme outside StoreThemeProvider");
  return c;
}

/** Same as useStoreTheme but safe outside a storefront (returns null). */
export function useOptionalStoreTheme() {
  return useContext(StoreThemeCtx);
}
