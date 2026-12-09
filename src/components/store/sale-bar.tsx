"use client";

import { useEffect, useState } from "react";
import { useStoreTheme } from "./theme-context";

function left(endsAt: string) {
  const ms = Math.max(0, new Date(endsAt).getTime() - Date.now());
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return { done: ms === 0, text: d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m` : `${pad(h)}:${pad(m)}:${pad(s)}` };
}

/** Ticks once a second; renders nothing on the server so the time is never out of step. */
export function useCountdown(endsAt: string | null) {
  const [t, setT] = useState<ReturnType<typeof left> | null>(null);
  useEffect(() => {
    if (!endsAt) return;
    setT(left(endsAt));
    const id = setInterval(() => setT(left(endsAt)), 1000);
    return () => clearInterval(id);
  }, [endsAt]);
  return t;
}

/** Thin bar above the header while a flash sale with "show banner" is live. */
export function SaleBar() {
  const { store } = useStoreTheme();
  const t = useCountdown(store.sale?.endsAt ?? null);
  if (!store.sale || t?.done) return null;
  return (
    <div className="sf-primary py-2 text-center text-xs font-semibold sm:text-sm" role="status">
      <span>{store.sale.name}: {store.sale.label}</span>
      {t && <span className="ml-2 inline-block rounded-full bg-black/15 px-2 py-0.5 tabular-nums">ends in {t.text}</span>}
    </div>
  );
}

/** "Sale ends in …" under a product's price. */
export function SaleNote({ name, endsAt }: { name: string; endsAt: string }) {
  const t = useCountdown(endsAt);
  if (t?.done) return null;
  return (
    <p className="text-sp mt-2 text-sm font-semibold">
      {name}{t ? <span className="sf-muted font-normal"> · ends in <span className="tabular-nums">{t.text}</span></span> : null}
    </p>
  );
}
