"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search, ShoppingBag, X } from "lucide-react";
import { useCart } from "./cart";

export function StoreHeader({ base, name, logoUrl }: { base: string; name: string; logoUrl: string | null }) {
  const { count, ready } = useCart();
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState("");
  const router = useRouter();

  return (
    <header className="sticky top-0 z-30 border-b border-black/5 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-5">
        {searching ? (
          <form
            className="flex flex-1 items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              router.push(`${base}?q=${encodeURIComponent(q)}#products`);
              setSearching(false);
            }}
          >
            <Search className="size-5 text-muted" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${name}`} className="h-10 flex-1 bg-transparent outline-none" />
            <button type="button" onClick={() => setSearching(false)} aria-label="Close search" className="p-2"><X className="size-5" /></button>
          </form>
        ) : (
          <>
            <Link href={base} className="flex min-w-0 items-center gap-2.5">
              {logoUrl ? (
                <img src={logoUrl} alt="" className="size-9 rounded-xl object-cover" />
              ) : (
                <span className="btn-store grid size-9 place-items-center rounded-xl font-store text-lg font-bold">{name.slice(0, 1)}</span>
              )}
              <span className="truncate font-store text-lg font-bold tracking-tight">{name}</span>
            </Link>
            <div className="ml-auto flex items-center gap-1">
              <button onClick={() => setSearching(true)} className="rounded-full p-2.5 hover:bg-black/5" aria-label="Search"><Search className="size-5" /></button>
              <Link href={`${base}/cart`} className="relative rounded-full p-2.5 hover:bg-black/5" aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}>
                <ShoppingBag className="size-5" />
                {ready && count > 0 && <span className="btn-store absolute top-0.5 right-0.5 grid min-w-5 place-items-center rounded-full px-1 text-[11px] font-bold">{count}</span>}
              </Link>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
