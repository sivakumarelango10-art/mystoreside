"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy, X } from "lucide-react";
import { useStoreTheme } from "./theme-context";
import { Img } from "@/components/img";

/** Merchant's promotional pop-up. Frequency is remembered per store in the browser. */
export function PromoPopup({ forceOpen }: { forceOpen?: boolean }) {
  const { theme, store, preview } = useStoreTheme();
  const p = theme.popup;
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const key = `sh_popup_${store.slug}`;

  useEffect(() => {
    if (preview) {
      setOpen(Boolean(forceOpen && p.enabled));
      return;
    }
    if (!p.enabled) return;
    const seen = p.frequency === "once" ? localStorage.getItem(key) : p.frequency === "session" ? sessionStorage.getItem(key) : null;
    if (seen) return;
    const t = setTimeout(() => setOpen(true), p.delay * 1000);
    return () => clearTimeout(t);
  }, [p.enabled, p.frequency, p.delay, key, preview, forceOpen]);

  function close() {
    setOpen(false);
    if (preview) return;
    if (p.frequency === "once") localStorage.setItem(key, "1");
    if (p.frequency === "session") sessionStorage.setItem(key, "1");
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] grid place-items-end bg-black/50 p-0 sm:place-items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sf-popup-title"
            onClick={(e) => e.stopPropagation()}
            initial={{ y: 60, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 300, damping: 28 }}
            className="relative grid w-full max-w-2xl overflow-hidden rounded-t-3xl sm:grid-cols-2 sm:rounded-[var(--sf-radius)]"
            style={{ backgroundColor: "var(--sf-bg)", color: "var(--sf-text)" }}
          >
            {p.image ? (
              <Img src={p.image} alt="" className="h-44 w-full object-cover sm:h-full" />
            ) : (
              <div className="sf-primary hidden place-items-center sm:grid">
                <span className="sf-h text-7xl opacity-90">%</span>
              </div>
            )}
            <div className="p-7 sm:p-9">
              <button onClick={close} className="absolute top-3 right-3 rounded-full bg-black/5 p-2 hover:bg-black/10" aria-label="Close"><X className="size-4" /></button>
              <h2 id="sf-popup-title" className="sf-h text-3xl">{p.heading}</h2>
              {p.body && <p className="sf-muted mt-3 text-sm leading-relaxed">{p.body}</p>}
              {p.couponCode && (
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(p.couponCode).catch(() => {});
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  }}
                  className="mt-5 flex w-full items-center justify-between rounded-xl border-2 border-dashed px-4 py-3 font-mono text-lg font-bold tracking-wider"
                  style={{ borderColor: "var(--sf-primary)", color: "var(--sf-primary)" }}
                  aria-label={`Copy code ${p.couponCode}`}
                >
                  {p.couponCode}
                  <span className="flex items-center gap-1 font-sans text-xs font-semibold tracking-normal">{copied ? <><Check className="size-3.5" />Copied</> : <><Copy className="size-3.5" />Copy</>}</span>
                </button>
              )}
              <button onClick={close} className="sf-btn mt-4 h-12 w-full">{p.ctaLabel || "Continue"}</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
