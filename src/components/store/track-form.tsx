"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function TrackForm({ slug }: { slug: string }) {
  const router = useRouter();
  const [number, setNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="mt-6 space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const res = await fetch(`/api/public/${slug}/track`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ number, phone }) });
        const d = await res.json().catch(() => ({}));
        setBusy(false);
        if (!res.ok) return setError(d.error ?? "Not found");
        router.push(`/s/${slug}/order/${d.token}`);
      }}
    >
      <input value={number} onChange={(e) => setNumber(e.target.value)} placeholder="Order number, e.g. 1024" inputMode="numeric" className="input h-12 rounded-xl" required />
      <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile number" inputMode="tel" className="input h-12 rounded-xl" required />
      {error && <p className="text-sm text-bad">{error}</p>}
      <button disabled={busy} className="btn-store h-12 w-full rounded-full font-semibold disabled:opacity-50">Find my order</button>
    </form>
  );
}
