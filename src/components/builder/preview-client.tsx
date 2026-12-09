"use client";

import { useEffect, useState } from "react";
import { StoreChrome } from "@/components/store/chrome";
import { StoreSections, type SectionData } from "@/components/store/sections";
import { ProductDetail } from "@/components/store/product-detail";
import type { PublicStore } from "@/components/store/theme-context";
import { parseTheme, type Theme } from "@/lib/theme/schema";

export type PreviewMessage = { type: "sh:theme"; theme: Theme; selectedId: string | null; view: "home" | "product"; popup: boolean; scroll?: boolean };

export function PreviewClient({
  store,
  initialTheme,
  data,
  detail,
}: {
  store: PublicStore;
  initialTheme: Theme;
  data: SectionData;
  detail: React.ComponentProps<typeof ProductDetail> | null;
}) {
  const [theme, setTheme] = useState(initialTheme);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState<"home" | "product">("home");
  const [popup, setPopup] = useState(false);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data?.type !== "sh:theme") return;
      const m = e.data as PreviewMessage;
      const t = parseTheme(m.theme);
      if (t) setTheme(t);
      setView(m.view);
      setPopup(m.popup);
      setSelectedId(m.selectedId);
      if (m.scroll && m.selectedId) {
        requestAnimationFrame(() => document.querySelector(`[data-section-id="${CSS.escape(m.selectedId!)}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
      }
    };
    window.addEventListener("message", onMsg);
    window.parent.postMessage({ type: "sh:ready" }, location.origin);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  return (
    <StoreChrome store={store} theme={theme} preview popupPreview={popup}>
      {view === "product" ? (
        detail ? (
          <ProductDetail {...detail} />
        ) : (
          <div className="mx-auto max-w-md px-6 py-24 text-center">
            <p className="sf-h text-2xl">Add a product to preview this page</p>
            <p className="sf-muted mt-2 text-sm">Your product page design shows up here once you have at least one active product.</p>
          </div>
        )
      ) : (
        <StoreSections sections={theme.sections} data={data} selectedId={selectedId} />
      )}
    </StoreChrome>
  );
}
