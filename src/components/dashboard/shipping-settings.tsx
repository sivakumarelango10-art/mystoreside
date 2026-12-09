"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Plus, Trash2 } from "lucide-react";
import { api, rupeesToPaise } from "@/lib/client";
import { Button, Card, CardHeader, Field, Input } from "@/components/ui";
import { useToast } from "@/components/toast";
import { cn } from "@/lib/utils";

type Init = {
  shippingMode: "FREE" | "FLAT" | "WEIGHT"; flatShippingFee: string; freeShippingAbove: string; slabs: { upToGrams: string; fee: string }[];
  shipFromName: string; shipFromPhone: string; shipFromLine1: string; shipFromLine2: string; shipFromCity: string; shipFromState: string; shipFromPincode: string; gstin: string;
};

export function ShippingSettings({ initial, canWeight }: { initial: Init; canWeight: boolean }) {
  const [s, setS] = useState(initial.slabs.length ? initial : { ...initial, slabs: [{ upToGrams: "500", fee: "50" }, { upToGrams: "1000", fee: "80" }] });
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const router = useRouter();
  const set = (k: keyof Init) => (e: React.ChangeEvent<HTMLInputElement>) => setS((x) => ({ ...x, [k]: e.target.value }));

  async function save() {
    setBusy(true);
    try {
      await api("/api/settings/shipping", {
        method: "PUT",
        body: {
          shippingMode: s.shippingMode,
          flatShippingFee: rupeesToPaise(s.flatShippingFee) ?? 0,
          freeShippingAbove: rupeesToPaise(s.freeShippingAbove),
          slabs: s.shippingMode === "WEIGHT" ? s.slabs.filter((x) => x.upToGrams).map((x) => ({ upToGrams: Number(x.upToGrams), fee: rupeesToPaise(x.fee) ?? 0 })) : [],
          shipFromName: s.shipFromName || null,
          shipFromPhone: s.shipFromPhone || null,
          shipFromLine1: s.shipFromLine1 || null,
          shipFromLine2: s.shipFromLine2 || null,
          shipFromCity: s.shipFromCity || null,
          shipFromState: s.shipFromState || null,
          shipFromPincode: s.shipFromPincode || null,
          gstin: s.gstin || null,
        },
      });
      toast("Shipping saved");
      router.refresh();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  const modes = [
    { key: "FREE", title: "Free shipping", body: "You cover delivery on every order." },
    { key: "FLAT", title: "Flat rate", body: "One delivery fee per order." },
    { key: "WEIGHT", title: "By weight", body: "Fee depends on total parcel weight.", locked: !canWeight },
  ] as const;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Delivery charges" />
        <div className="space-y-5 p-5">
          <div className="grid gap-3 sm:grid-cols-3">
            {modes.map((m) => (
              <button
                key={m.key}
                type="button"
                disabled={"locked" in m && m.locked}
                onClick={() => setS((x) => ({ ...x, shippingMode: m.key }))}
                className={cn("rounded-xl border p-4 text-left transition", s.shippingMode === m.key ? "border-ink bg-paper ring-1 ring-ink" : "border-line hover:border-ink/40", "locked" in m && m.locked && "opacity-50")}
              >
                <div className="flex items-center gap-1.5 font-semibold">{m.title}{"locked" in m && m.locked && <Lock className="size-3.5" />}</div>
                <div className="mt-0.5 text-xs text-muted">{m.body}</div>
              </button>
            ))}
          </div>
          {s.shippingMode === "FLAT" && (
            <Field label="Delivery fee (₹)" className="max-w-xs"><Input value={s.flatShippingFee} onChange={set("flatShippingFee")} inputMode="decimal" /></Field>
          )}
          {s.shippingMode === "WEIGHT" && (
            <div className="space-y-2">
              <div className="grid grid-cols-[1fr_1fr_auto] gap-2 text-xs font-semibold text-muted"><span>Up to (grams)</span><span>Fee (₹)</span><span /></div>
              {s.slabs.map((sl, i) => (
                <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                  <Input value={sl.upToGrams} inputMode="numeric" onChange={(e) => setS((x) => ({ ...x, slabs: x.slabs.map((y, j) => (j === i ? { ...y, upToGrams: e.target.value } : y)) }))} />
                  <Input value={sl.fee} inputMode="decimal" onChange={(e) => setS((x) => ({ ...x, slabs: x.slabs.map((y, j) => (j === i ? { ...y, fee: e.target.value } : y)) }))} />
                  <button type="button" onClick={() => setS((x) => ({ ...x, slabs: x.slabs.filter((_, j) => j !== i) }))} className="rounded-lg p-2 text-muted hover:text-bad" aria-label="Remove slab"><Trash2 className="size-4" /></button>
                </div>
              ))}
              <Button type="button" size="sm" variant="secondary" onClick={() => setS((x) => ({ ...x, slabs: [...x.slabs, { upToGrams: "", fee: "" }] }))}><Plus className="size-4" /> Add slab</Button>
              <p className="text-xs text-muted">Parcels heavier than the last slab are charged that slab's fee for every started block of its weight.</p>
            </div>
          )}
          {s.shippingMode !== "FREE" && (
            <Field label="Free delivery on orders above (₹)" hint="Leave empty to always charge." className="max-w-xs">
              <Input value={s.freeShippingAbove} onChange={set("freeShippingAbove")} inputMode="decimal" placeholder="999" />
            </Field>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title="Pickup / return address" description="Printed as the sender on shipping labels." />
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="Name"><Input value={s.shipFromName} onChange={set("shipFromName")} /></Field>
          <Field label="Phone"><Input value={s.shipFromPhone} onChange={set("shipFromPhone")} inputMode="tel" /></Field>
          <Field label="Address line 1" className="sm:col-span-2"><Input value={s.shipFromLine1} onChange={set("shipFromLine1")} /></Field>
          <Field label="Address line 2" className="sm:col-span-2"><Input value={s.shipFromLine2} onChange={set("shipFromLine2")} /></Field>
          <Field label="City"><Input value={s.shipFromCity} onChange={set("shipFromCity")} /></Field>
          <Field label="State"><Input value={s.shipFromState} onChange={set("shipFromState")} /></Field>
          <Field label="Pincode"><Input value={s.shipFromPincode} onChange={set("shipFromPincode")} inputMode="numeric" maxLength={6} /></Field>
          <Field label="GSTIN (optional)"><Input value={s.gstin} onChange={set("gstin")} maxLength={15} className="uppercase" /></Field>
        </div>
      </Card>
      <Button variant="brand" size="lg" loading={busy} onClick={save}>Save shipping</Button>
    </div>
  );
}
