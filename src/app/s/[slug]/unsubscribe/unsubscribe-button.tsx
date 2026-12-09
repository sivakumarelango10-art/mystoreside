"use client";

import { useState } from "react";

export function UnsubscribeButton({ slug, s, t }: { slug: string; s: string; t: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  if (state === "done") return <p className="mt-6 font-semibold">Done. You&apos;re unsubscribed.</p>;
  return (
    <div className="mt-6">
      <button
        disabled={state === "busy"}
        onClick={async () => {
          setState("busy");
          const r = await fetch(`/api/public/${slug}/unsubscribe`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ s, t }) });
          setState(r.ok ? "done" : "error");
        }}
        className="sf-btn h-12 px-8 font-semibold disabled:opacity-60"
      >
        Unsubscribe
      </button>
      {state === "error" && <p className="mt-3 text-sm text-bad">That didn&apos;t work. Try the link again.</p>}
    </div>
  );
}
