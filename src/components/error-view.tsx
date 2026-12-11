"use client";

import { useEffect } from "react";
import { RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Shared body for route error boundaries: says what happened and offers a retry.
 * `store` styles the buttons with the store's theme instead of the platform's.
 */
export function ErrorView({ error, reset, home, homeLabel, store = false }: {
  error: Error & { digest?: string };
  reset: () => void;
  home: string;
  homeLabel: string;
  store?: boolean;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const base = "inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition";
  return (
    <div role="alert" className="mx-auto grid min-h-[50dvh] max-w-md place-items-center px-6 py-16 text-center">
      <div>
        <h1 className={cn("text-3xl", store ? "sf-h" : "h-display")}>This page didn't load</h1>
        <p className="mt-3 opacity-70">Something went wrong on our side. Try again, and if it keeps happening, come back in a few minutes.</p>
        {error.digest && <p className="mt-2 text-xs opacity-50">Reference: {error.digest}</p>}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button onClick={reset} className={cn(base, store ? "sf-btn" : "bg-brand text-white hover:bg-brand-dark")}>
            <RotateCw className="size-4" /> Try again
          </button>
          <a href={home} className={cn(base, store ? "sf-btn-ghost" : "text-ink ring-1 ring-line hover:bg-sand")}>{homeLabel}</a>
        </div>
      </div>
    </div>
  );
}
