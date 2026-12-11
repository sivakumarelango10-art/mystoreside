"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Loader2, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { Img } from "@/components/img";

type Item = { productId: string; name: string; imageUrl: string | null; reviewed: boolean };

/** Shown on a delivered order: one short review per product bought. */
export function ReviewForm({ token, items, defaultName }: { token: string; items: Item[]; defaultName: string }) {
  const [done, setDone] = useState<Record<string, boolean>>(() => Object.fromEntries(items.map((i) => [i.productId, i.reviewed])));
  const left = items.filter((i) => !done[i.productId]);
  if (items.length === 0) return null;
  return (
    <section className="sf-surface sf-r mt-6 p-6" aria-labelledby="review-heading">
      <h2 id="review-heading" className="sf-h text-2xl">{left.length ? "How was everything?" : "Thanks for your reviews"}</h2>
      <p className="sf-muted mt-1 text-sm">{left.length ? "Your review helps other buyers, and the seller reads every one." : "They'll appear on the store once the seller publishes them."}</p>
      <ul className="mt-5 space-y-4">
        {items.map((it) => (
          <li key={it.productId}>
            <AnimatePresence mode="wait" initial={false}>
              {done[it.productId] ? (
                <motion.div key="done" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 text-sm">
                  <Thumb src={it.imageUrl} />
                  <span className="flex-1">{it.name}</span>
                  <span className="flex items-center gap-1 font-semibold"><Check className="size-4" /> Reviewed</span>
                </motion.div>
              ) : (
                <motion.div key="form" exit={{ opacity: 0, y: -6 }}>
                  <OneReview token={token} item={it} defaultName={defaultName} onDone={() => setDone((d) => ({ ...d, [it.productId]: true }))} />
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Thumb({ src }: { src: string | null }) {
  return <span className="size-12 shrink-0 overflow-hidden rounded-xl bg-white">{src && <Img src={src} alt="" className="size-full object-cover" />}</span>;
}

function OneReview({ token, item, defaultName, onDone }: { token: string; item: Item; defaultName: string; onDone: () => void }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [name, setName] = useState(defaultName.split(" ")[0] ?? "");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!rating) return setError("Pick a star rating.");
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/public/orders/${token}/reviews`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId: item.productId, rating, name, body }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Couldn't send your review.");
      onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const shown = hover || rating;
  return (
    <form onSubmit={submit} className="sf-line rounded-2xl border bg-[var(--sf-bg)] p-4">
      <div className="flex items-center gap-3">
        <Thumb src={item.imageUrl} />
        <span className="flex-1 text-sm font-semibold">{item.name}</span>
      </div>
      <fieldset className="mt-3">
        <legend className="sr-only">Rating for {item.name}</legend>
        <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer" onMouseEnter={() => setHover(n)}>
              <input type="radio" name={`rating-${item.productId}`} value={n} checked={rating === n} onChange={() => setRating(n)} className="peer sr-only" />
              <motion.span whileTap={{ scale: 0.8 }} className="block rounded peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--sf-primary)]">
                <Star className={cn("size-8 transition-colors", n <= shown ? "fill-amber-400 text-amber-400" : "text-black/15")} aria-hidden />
              </motion.span>
              <span className="sr-only">{n} star{n > 1 ? "s" : ""}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="mt-3 block text-sm font-medium">
        Your review
        <textarea value={body} onChange={(e) => setBody(e.target.value)} required minLength={4} maxLength={1000} rows={3} placeholder="Fit, fabric, packing, delivery…" className="sf-line mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--sf-primary)]" />
      </label>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
        <label className="block flex-1 text-sm font-medium">
          Name shown with your review
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} className="sf-line mt-1 h-11 w-full rounded-xl border bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-[var(--sf-primary)]" />
        </label>
        <button disabled={busy} className="sf-btn h-11 px-6 disabled:opacity-60">{busy ? <Loader2 className="size-4 animate-spin" /> : "Send review"}</button>
      </div>
      {error && <p className="mt-2 text-sm text-red-600" role="alert">{error}</p>}
    </form>
  );
}
