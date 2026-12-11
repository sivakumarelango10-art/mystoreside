"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";
import { Button, Field, Input } from "@/components/ui";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const params = useSearchParams();
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [confirm, setConfirm] = useState("");
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (mode === "signup" && f.password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }
    setBusy(true);
    try {
      const res = await api<{ next: string }>(`/api/auth/${mode}`, { body: mode === "login" ? { email: f.email, password: f.password } : { ...f, acceptTerms: agree } });
      const next = params.get("next");
      router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : res.next);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div>
      <h1 className="h-display text-4xl">{mode === "login" ? "Welcome back" : "Start selling today"}</h1>
      <p className="mt-2 text-muted">{mode === "login" ? "Log in to manage your store." : "Free forever plan. No card needed."}</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        {mode === "signup" && (
          <Field label="Your name"><Input autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required minLength={2} /></Field>
        )}
        <Field label="Email"><Input type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></Field>
        <Field
          label={mode === "signup" ? "Create password" : "Password"}
          hint={mode === "signup" ? "At least 8 characters, with letters and a number" : <Link href="/forgot-password" className="font-semibold text-brand">Forgot password?</Link>}
        >
          <Input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required minLength={mode === "signup" ? 8 : 1} />
        </Field>
        {mode === "signup" && (
          <Field label="Confirm password" error={confirm && confirm !== f.password ? "Passwords don't match yet" : null}>
            <Input type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required aria-invalid={Boolean(confirm) && confirm !== f.password} />
          </Field>
        )}
        {mode === "signup" && (
          <label className="flex items-start gap-2.5 text-sm text-ink-2">
            <input type="checkbox" required checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[var(--color-brand)]" />
            <span>
              I agree to the <Link href="/terms" target="_blank" className="font-semibold text-brand underline underline-offset-2">Terms and Conditions</Link> and have read the{" "}
              <Link href="/privacy" target="_blank" className="font-semibold text-brand underline underline-offset-2">Privacy Policy</Link>.
            </span>
          </label>
        )}
        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
        <Button type="submit" variant="brand" size="lg" className="w-full" loading={busy}>{mode === "login" ? "Log in" : "Create my account"}</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        {mode === "login" ? <>New to Storehub? <Link href="/signup" className="font-semibold text-ink">Create a store</Link></> : <>Already selling? <Link href="/login" className="font-semibold text-ink">Log in</Link></>}
      </p>
    </div>
  );
}
