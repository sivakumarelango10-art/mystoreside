"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { Button, Card, CardHeader, Field, Input } from "@/components/ui";
import { useToast } from "@/components/toast";

export function AccountSettings({ user }: { user: { name: string; email: string; phone: string } }) {
  const toast = useToast();
  const router = useRouter();
  const [p, setP] = useState(user);
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [del, setDel] = useState({ password: "", confirm: "" });
  const [busy, setBusy] = useState<string | null>(null);

  async function run(key: string, fn: () => Promise<unknown>, msg: string) {
    setBusy(key);
    try {
      await fn();
      toast(msg);
      router.refresh();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <Card>
        <CardHeader title="Profile" />
        <form className="grid gap-4 p-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); run("p", () => api("/api/account", { method: "PATCH", body: { name: p.name, phone: p.phone || null } }), "Profile saved"); }}>
          <Field label="Your name"><Input value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></Field>
          <Field label="Mobile number"><Input value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} inputMode="tel" /></Field>
          <Field label="Email" hint="Contact support to change your login email." className="sm:col-span-2"><Input value={p.email} disabled /></Field>
          <div><Button type="submit" loading={busy === "p"}>Save profile</Button></div>
        </form>
      </Card>
      <Card>
        <CardHeader title="Password" />
        <form className="grid gap-4 p-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); run("pw", () => api("/api/account", { method: "PATCH", body: pw }).then(() => setPw({ currentPassword: "", newPassword: "" })), "Password changed"); }}>
          <Field label="Current password"><Input type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required /></Field>
          <Field label="New password" hint="8+ characters with a number"><Input type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required /></Field>
          <div><Button type="submit" variant="secondary" loading={busy === "pw"}>Change password</Button></div>
        </form>
      </Card>
      <Card className="border-red-200">
        <CardHeader title="Delete account" description="Removes your store, products, orders and customers permanently. This can't be undone." />
        <form
          className="grid gap-4 p-5 sm:grid-cols-2"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy("del");
            try {
              await api("/api/account", { method: "DELETE", body: del });
              window.location.href = "/";
            } catch (err) {
              toast((err as Error).message, "error");
              setBusy(null);
            }
          }}
        >
          <Field label="Password"><Input type="password" value={del.password} onChange={(e) => setDel({ ...del, password: e.target.value })} required /></Field>
          <Field label='Type "DELETE" to confirm'><Input value={del.confirm} onChange={(e) => setDel({ ...del, confirm: e.target.value })} required /></Field>
          <div><Button type="submit" variant="danger" loading={busy === "del"} disabled={del.confirm !== "DELETE"}>Delete everything</Button></div>
        </form>
      </Card>
    </>
  );
}
