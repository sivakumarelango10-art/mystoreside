"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { useToast } from "@/components/toast";
import { Button, Card, Field, Input, Switch } from "@/components/ui";
import { formatINR } from "@/lib/money";
import { pointsFor, pointsValue } from "@/lib/loyalty-rules";
import type { LoyaltySettings } from "@/lib/loyalty-schema";
import { cn, formatDate } from "@/lib/utils";

type Top = { id: string; name: string; phone: string; points: number; orderCount: number };
type Entry = { id: string; name: string; delta: number; reason: string; note: string | null; createdAt: string };

const REASON: Record<string, string> = { earn: "Earned", earn_revoke: "Taken back", referral: "Referral", referral_revoke: "Referral taken back", redeem: "Redeemed", adjust: "Adjusted" };

export function LoyaltyManager({ settings, top, recent, referrals }: { settings: LoyaltySettings; top: Top[]; recent: Entry[]; referrals: number }) {
  const toast = useToast();
  const router = useRouter();
  const [s, setS] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [adjust, setAdjust] = useState<{ id: string; name: string; delta: string; note: string } | null>(null);
  const set = <K extends keyof LoyaltySettings>(k: K, v: LoyaltySettings[K]) => setS((p) => ({ ...p, [k]: v }));
  const num = (v: string) => Math.max(0, Math.round(Number(v) || 0));

  // A worked example so the merchant sees what the numbers mean.
  const examplePts = pointsFor(250_000, s.loyaltyEarnPer100);
  const ordersToRedeem = examplePts ? Math.ceil(s.loyaltyMinRedeem / examplePts) : 0;
  const giveBack = examplePts ? ((pointsValue(examplePts, s.loyaltyPointValue) / 250_000) * 100).toFixed(1) : "0";

  async function save() {
    setSaving(true);
    try {
      await api("/api/loyalty", { method: "PUT", body: s });
      toast("Saved");
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't save", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4 p-6">
          <div className="flex items-center justify-between gap-3">
            <div><h2 className="font-semibold">Points</h2><p className="text-sm text-muted">Earned on delivered orders, taken back if cancelled or refunded.</p></div>
            <Switch checked={s.loyaltyEnabled} onChange={(v) => set("loyaltyEnabled", v)} label="Points programme" />
          </div>
          <div className={cn("grid gap-4 sm:grid-cols-3", !s.loyaltyEnabled && "pointer-events-none opacity-50")}>
            <Field label="Points per ₹100"><Input type="number" min={1} max={100} value={s.loyaltyEarnPer100} onChange={(e) => set("loyaltyEarnPer100", num(e.target.value))} /></Field>
            <Field label="1 point is worth (paise)"><Input type="number" min={1} value={s.loyaltyPointValue} onChange={(e) => set("loyaltyPointValue", num(e.target.value))} /></Field>
            <Field label="Least to redeem"><Input type="number" min={1} value={s.loyaltyMinRedeem} onChange={(e) => set("loyaltyMinRedeem", num(e.target.value))} /></Field>
          </div>
          <p className="rounded-2xl bg-sand px-4 py-3 text-sm text-ink-2">
            A ₹2,500 order earns <b>{examplePts} points</b>, worth {formatINR(pointsValue(examplePts, s.loyaltyPointValue))}. That&apos;s about {giveBack}% back. A regular can redeem after {ordersToRedeem || "—"} order{ordersToRedeem === 1 ? "" : "s"} like that.
          </p>
        </Card>

        <Card className="space-y-4 p-6">
          <div className="flex items-center justify-between gap-3">
            <div><h2 className="font-semibold">Referrals</h2><p className="text-sm text-muted">Each customer gets a code to share. It works once per new buyer.</p></div>
            <Switch checked={s.referralEnabled} onChange={(v) => set("referralEnabled", v)} label="Referrals" />
          </div>
          <div className={cn("grid gap-4 sm:grid-cols-2", !s.referralEnabled && "pointer-events-none opacity-50")}>
            <Field label="Friend's first-order discount (%)"><Input type="number" min={1} max={50} value={s.referralPercent} onChange={(e) => set("referralPercent", num(e.target.value))} /></Field>
            <Field label="Points for the referrer"><Input type="number" min={0} value={s.referralReward} onChange={(e) => set("referralReward", num(e.target.value))} /></Field>
          </div>
          <p className="rounded-2xl bg-sand px-4 py-3 text-sm text-ink-2">
            The referrer gets {s.referralReward} points ({formatINR(pointsValue(s.referralReward, s.loyaltyPointValue))}) once the friend&apos;s order is delivered. {referrals} referral{referrals === 1 ? "" : "s"} rewarded so far.
            {!s.loyaltyEnabled && s.referralEnabled && " Turn on points so referrers can spend their reward."}
          </p>
        </Card>
      </div>
      <div className="flex justify-end"><Button variant="brand" loading={saving} onClick={save}>Save changes</Button></div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <h2 className="border-b border-line px-6 py-4 font-semibold">Top balances</h2>
          {top.length === 0 ? <p className="px-6 py-8 text-sm text-muted">Nobody has points yet. They arrive as orders are delivered.</p> : (
            <ul className="divide-y divide-line">
              {top.map((c) => (
                <li key={c.id} className="px-6 py-3 text-sm">
                  <div className="flex items-center gap-3">
                    <div className="min-w-0 flex-1"><div className="truncate font-medium">{c.name}</div><div className="text-xs text-muted">{c.phone} · {c.orderCount} order{c.orderCount === 1 ? "" : "s"}</div></div>
                    <div className="font-semibold tabular-nums">{c.points}</div>
                    <Button size="sm" variant="ghost" onClick={() => setAdjust({ id: c.id, name: c.name, delta: "", note: "" })}>Adjust</Button>
                  </div>
                  {adjust?.id === c.id && (
                    <div className="mt-3 flex flex-wrap items-end gap-2">
                      <Field label="Points (+ or −)"><Input type="number" className="w-28" value={adjust.delta} onChange={(e) => setAdjust({ ...adjust, delta: e.target.value })} /></Field>
                      <Field label="Reason"><Input className="w-48" value={adjust.note} onChange={(e) => setAdjust({ ...adjust, note: e.target.value })} placeholder="Late delivery" /></Field>
                      <Button size="sm" variant="brand" onClick={async () => {
                        try { await api("/api/loyalty", { body: { customerId: c.id, delta: Math.round(Number(adjust.delta)), note: adjust.note } }); toast("Points updated"); setAdjust(null); router.refresh(); }
                        catch (e) { toast(e instanceof Error ? e.message : "Couldn't update", "error"); }
                      }}>Apply</Button>
                      <Button size="sm" variant="ghost" onClick={() => setAdjust(null)}>Cancel</Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="overflow-hidden">
          <h2 className="border-b border-line px-6 py-4 font-semibold">Recent activity</h2>
          {recent.length === 0 ? <p className="px-6 py-8 text-sm text-muted">Points earned, redeemed and adjusted show up here.</p> : (
            <ul className="divide-y divide-line">
              {recent.map((e) => (
                <li key={e.id} className="flex items-center gap-3 px-6 py-3 text-sm">
                  <div className="min-w-0 flex-1"><div className="truncate"><b className="font-medium">{e.name}</b> <span className="text-muted">{REASON[e.reason] ?? e.reason}</span></div><div className="truncate text-xs text-muted">{e.note} · {formatDate(e.createdAt, true)}</div></div>
                  <div className={cn("font-semibold tabular-nums", e.delta > 0 ? "text-ok" : "text-bad")}>{e.delta > 0 ? "+" : ""}{e.delta}</div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
