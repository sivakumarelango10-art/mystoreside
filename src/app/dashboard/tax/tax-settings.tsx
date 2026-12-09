"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import { useToast } from "@/components/toast";
import { Button, Card, Field, Input } from "@/components/ui";
import { Segmented, Toggle } from "@/components/builder/fields";
import { GST_RATES, GSTIN_RE, INDIAN_STATES } from "@/lib/gst";
import { computeTax, formatRate } from "@/lib/pricing";
import { formatINR } from "@/lib/money";

type S = { gstEnabled: boolean; pricesIncludeTax: boolean; defaultTaxRate: number; gstin: string; shipFromState: string };

export function TaxSettings({ initial, productCounts }: { initial: S; productCounts: { custom: number; total: number } }) {
  const toast = useToast();
  const [s, setS] = useState(initial);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof S>(k: K, v: S[K]) => setS((x) => ({ ...x, [k]: v }));
  const gstinBad = s.gstin.length > 0 && !GSTIN_RE.test(s.gstin.toUpperCase());

  // A worked example so the choice between inclusive and exclusive prices is concrete.
  const ex = computeTax([{ lineTotal: 100_000, rate: s.defaultTaxRate }], 0, { inclusive: s.pricesIncludeTax, sellerState: s.shipFromState, buyerState: s.shipFromState });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/tax", { method: "PUT", body: { ...s, gstin: s.gstin.toUpperCase() || null, shipFromState: s.shipFromState || null } });
      toast("Tax settings saved");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't save", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <Card className="p-6">
        <Toggle label="Charge GST" hint="Works out GST on every order and shows the breakdown on invoices." checked={s.gstEnabled} onChange={(v) => set("gstEnabled", v)} />
      </Card>
      {s.gstEnabled && (
        <>
          <Card className="space-y-5 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="GSTIN" hint={gstinBad ? "This doesn't look like a 15-character GSTIN" : "Printed on invoices"}>
                <Input value={s.gstin} onChange={(e) => set("gstin", e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 15))} className="font-mono uppercase" placeholder="22AAAAA0000A1Z5" aria-invalid={gstinBad} />
              </Field>
              <Field label="Your state" hint="Same-state orders get CGST + SGST, others IGST">
                <select className="input" value={s.shipFromState} onChange={(e) => set("shipFromState", e.target.value)} required>
                  <option value="">Pick a state</option>
                  {INDIAN_STATES.map((x) => <option key={x}>{x}</option>)}
                </select>
              </Field>
            </div>
            <div>
              <span className="label">Your prices</span>
              <Segmented label="Your prices" value={s.pricesIncludeTax ? "incl" : "excl"} onChange={(v) => set("pricesIncludeTax", v === "incl")} options={[["incl", "Include GST"], ["excl", "GST added at checkout"]]} />
            </div>
            <Field label="Default rate" hint="Used for products without their own rate. Set a product's rate and HSN code on its page.">
              <select className="input" value={s.defaultTaxRate} onChange={(e) => set("defaultTaxRate", Number(e.target.value))}>
                {GST_RATES.map((r) => <option key={r} value={r}>{formatRate(r)}</option>)}
              </select>
            </Field>
            <div className="rounded-2xl bg-sand px-4 py-3 text-sm">
              A product priced at {formatINR(100_000)} at {formatRate(s.defaultTaxRate)}:{" "}
              {s.pricesIncludeTax
                ? <>the buyer pays {formatINR(100_000)}, of which {formatINR(ex.total)} is GST.</>
                : <>the buyer pays {formatINR(100_000 + ex.total)}, including {formatINR(ex.total)} GST.</>}
              <div className="mt-1 text-xs text-muted">{productCounts.custom} of {productCounts.total} products have their own rate.</div>
            </div>
          </Card>
          <p className="px-1 text-xs text-muted">
            Storehub works out GST from the rates you choose. It doesn&apos;t file returns or decide which rate applies to a product. Check rates and HSN codes with your accountant. Shipping fees aren&apos;t taxed here.
          </p>
        </>
      )}
      <Button type="submit" variant="brand" loading={busy}>Save tax settings</Button>
    </form>
  );
}
