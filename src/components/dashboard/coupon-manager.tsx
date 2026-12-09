"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { api, rupeesToPaise } from "@/lib/client";
import { Badge, Button, Card, CardHeader, Field, Input, Select } from "@/components/ui";
import { useToast } from "@/components/toast";
import { formatINR } from "@/lib/money";
import { formatDate } from "@/lib/utils";

type Coupon = {
  id: string;
  code: string;
  type: "PERCENT" | "FLAT";
  value: number;
  minOrder: number;
  maxDiscount: number | null;
  usageLimit: number | null;
  usedCount: number;
  expiresAt: string | null;
  active: boolean;
};

export function CouponManager({ initial }: { initial: Coupon[] }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ code: "", type: "PERCENT", value: "10", minOrder: "", maxDiscount: "", usageLimit: "", expiresAt: "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/coupons", {
        body: {
          code: f.code,
          type: f.type,
          value: f.type === "PERCENT" ? Number(f.value) : rupeesToPaise(f.value),
          minOrder: rupeesToPaise(f.minOrder) ?? 0,
          maxDiscount: f.type === "PERCENT" ? rupeesToPaise(f.maxDiscount) : null,
          usageLimit: f.usageLimit ? Number(f.usageLimit) : null,
          expiresAt: f.expiresAt ? new Date(`${f.expiresAt}T23:59:59+05:30`).toISOString() : null,
        },
      });
      toast(`Coupon ${f.code.toUpperCase()} created`);
      setF({ code: "", type: "PERCENT", value: "10", minOrder: "", maxDiscount: "", usageLimit: "", expiresAt: "" });
      router.refresh();
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function toggle(c: Coupon) {
    await api(`/api/coupons/${c.id}`, { method: "PATCH", body: { active: !c.active } });
    router.refresh();
  }
  async function remove(c: Coupon) {
    if (!confirm(`Delete ${c.code}?`)) return;
    await api(`/api/coupons/${c.id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="New coupon" />
        <form onSubmit={create} className="grid gap-4 p-5 sm:grid-cols-4">
          <Field label="Code" className="sm:col-span-2">
            <Input value={f.code} onChange={set("code")} placeholder="DIWALI20" className="font-mono uppercase" required maxLength={20} />
          </Field>
          <Field label="Type">
            <Select value={f.type} onChange={set("type")}>
              <option value="PERCENT">% off</option>
              <option value="FLAT">₹ off</option>
            </Select>
          </Field>
          <Field label={f.type === "PERCENT" ? "Percent" : "Amount (₹)"}>
            <Input value={f.value} onChange={set("value")} inputMode="decimal" required />
          </Field>
          <Field label="Min. order (₹)"><Input value={f.minOrder} onChange={set("minOrder")} inputMode="decimal" placeholder="0" /></Field>
          {f.type === "PERCENT" && <Field label="Max discount (₹)"><Input value={f.maxDiscount} onChange={set("maxDiscount")} inputMode="decimal" placeholder="No cap" /></Field>}
          <Field label="Total uses"><Input value={f.usageLimit} onChange={set("usageLimit")} inputMode="numeric" placeholder="Unlimited" /></Field>
          <Field label="Expires on"><Input type="date" value={f.expiresAt} onChange={set("expiresAt")} /></Field>
          <div className="sm:col-span-4"><Button type="submit" variant="brand" loading={busy}>Create coupon</Button></div>
        </form>
      </Card>
      <Card>
        <CardHeader title={`${initial.length} coupon${initial.length === 1 ? "" : "s"}`} />
        {initial.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted">No coupons yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {initial.map((c) => {
              const expired = c.expiresAt && new Date(c.expiresAt) < new Date();
              const usedUp = c.usageLimit != null && c.usedCount >= c.usageLimit;
              return (
                <li key={c.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                  <code className="rounded-lg border border-dashed border-ink/30 bg-paper px-2.5 py-1 font-mono font-bold">{c.code}</code>
                  <div className="min-w-0 flex-1 text-sm">
                    <div className="font-medium">
                      {c.type === "PERCENT" ? `${c.value}% off` : `${formatINR(c.value)} off`}
                      {c.maxDiscount != null && ` up to ${formatINR(c.maxDiscount)}`}
                      {c.minOrder > 0 && ` on ${formatINR(c.minOrder)}+`}
                    </div>
                    <div className="text-xs text-muted">
                      Used {c.usedCount}{c.usageLimit != null && ` of ${c.usageLimit}`}{c.expiresAt && ` · ends ${formatDate(c.expiresAt)}`}
                    </div>
                  </div>
                  <Badge tone={expired || usedUp ? "neutral" : c.active ? "ok" : "neutral"}>{expired ? "Expired" : usedUp ? "Used up" : c.active ? "Active" : "Paused"}</Badge>
                  <Button size="sm" variant="secondary" onClick={() => toggle(c)}>{c.active ? "Pause" : "Resume"}</Button>
                  <button onClick={() => remove(c)} className="rounded-lg p-2 text-muted hover:bg-red-50 hover:text-bad" aria-label="Delete"><Trash2 className="size-4" /></button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
