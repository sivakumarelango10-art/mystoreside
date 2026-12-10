"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

async function post(url: string, body: object = {}) {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
  return data;
}

/** Two steps: email, then the 6-digit code from the inbox. */
export function AccountSignIn({ slug }: { slug: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await post(`/api/public/${slug}/account/code`, { email });
      setStep("code");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await post(`/api/public/${slug}/account/verify`, { email, code });
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const input = "h-12 w-full rounded-xl border border-black/15 bg-white px-4 text-base outline-none focus:border-black/40";
  return step === "email" ? (
    <form onSubmit={send} className="mt-6 space-y-3">
      <label className="block text-sm font-medium" htmlFor="acc-email">Email</label>
      <input id="acc-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} placeholder="you@example.com" />
      {error && <p className="text-sm text-bad" role="alert">{error}</p>}
      <button disabled={busy} className="sf-btn h-12 w-full font-semibold disabled:opacity-60">{busy ? "Sending…" : "Email me a code"}</button>
    </form>
  ) : (
    <form onSubmit={verify} className="mt-6 space-y-3">
      <p className="text-sm">We sent a 6-digit code to <b>{email}</b>. It works for 10 minutes.</p>
      <label className="block text-sm font-medium" htmlFor="acc-code">Code</label>
      <input id="acc-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required autoFocus value={code} onChange={(e) => setCode(e.target.value)} className={`${input} text-center font-mono text-2xl tracking-[0.4em]`} />
      {error && <p className="text-sm text-bad" role="alert">{error}</p>}
      <button disabled={busy} className="sf-btn h-12 w-full font-semibold disabled:opacity-60">{busy ? "Checking…" : "Sign in"}</button>
      <div className="flex justify-between text-sm">
        <button type="button" className="underline underline-offset-2" onClick={() => { setStep("email"); setCode(""); setError(null); }}>Use a different email</button>
        <button type="button" className="underline underline-offset-2 disabled:opacity-50" disabled={busy || resent} onClick={async () => { await send(); setResent(true); }}>{resent ? "New code sent" : "Send a new code"}</button>
      </div>
    </form>
  );
}

export function SignOutButton({ slug }: { slug: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      disabled={busy}
      onClick={async () => { setBusy(true); await post(`/api/public/${slug}/account/logout`).catch(() => null); router.refresh(); }}
      className="rounded-full border border-black/15 px-4 py-2 text-sm font-semibold disabled:opacity-60"
    >
      Sign out
    </button>
  );
}
