"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";
import { Button, Field, Input } from "@/components/ui";

export function PasswordForms({ mode, token }: { mode: "forgot" | "reset"; token?: string }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [confirm, setConfirm] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (mode === "reset" && value !== confirm) {
      setError("The two passwords don't match.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "forgot") {
        await api("/api/auth/forgot", { body: { email: value } });
        setSent(true);
      } else {
        await api("/api/auth/reset", { body: { token, password: value } });
        router.push("/dashboard");
        router.refresh();
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div>
        <h1 className="h-display text-4xl">Check your email</h1>
        <p className="mt-3 text-muted">If an account exists for <b>{value}</b>, a reset link is on its way. It works for one hour.</p>
        <Link href="/login" className="mt-6 inline-block font-semibold text-brand">Back to log in</Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="h-display text-4xl">{mode === "forgot" ? "Forgot your password?" : "Set a new password"}</h1>
      <p className="mt-2 text-muted">{mode === "forgot" ? "We'll email you a link to reset it." : "Use at least 8 characters with a number."}</p>
      {mode === "reset" && !token ? (
        <p className="mt-6 rounded-xl bg-red-50 p-3 text-sm text-bad">This link is missing its token. <Link href="/forgot-password" className="underline">Ask for a new one.</Link></p>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-4">
          <Field label={mode === "forgot" ? "Email" : "Create new password"}>
            <Input type={mode === "forgot" ? "email" : "password"} autoComplete={mode === "forgot" ? "email" : "new-password"} value={value} onChange={(e) => setValue(e.target.value)} required />
          </Field>
          {mode === "reset" && (
            <Field label="Confirm new password" error={confirm && confirm !== value ? "Passwords don't match yet" : null}>
              <Input type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required aria-invalid={Boolean(confirm) && confirm !== value} />
            </Field>
          )}
          {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
          <Button type="submit" variant="brand" size="lg" className="w-full" loading={busy}>{mode === "forgot" ? "Send reset link" : "Save password"}</Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm"><Link href="/login" className="text-muted">Back to log in</Link></p>
    </div>
  );
}
