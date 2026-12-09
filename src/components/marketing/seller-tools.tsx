"use client";

import { useState } from "react";
import { Calculator, MessageCircle, Percent, Receipt } from "lucide-react";
import { formatINR } from "@/lib/money";
import { Field, Input } from "@/components/ui";
import { CopyButton } from "@/components/copy-button";

const n = (v: string) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const inr = (rupees: number) => formatINR(Math.round(rupees * 100));

function Tool({ icon: Icon, title, children }: { icon: typeof Calculator; title: string; children: React.ReactNode }) {
  return (
    <div className="card p-6">
      <div className="flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand-dark"><Icon className="size-5" /></div>
        <h2 className="font-semibold">{title}</h2>
      </div>
      <div className="mt-5">{children}</div>
    </div>
  );
}

function Result({ rows }: { rows: [string, string, boolean?][] }) {
  return (
    <dl className="mt-4 space-y-1.5 rounded-xl bg-paper p-4 text-sm">
      {rows.map(([k, v, strong]) => (
        <div key={k} className={`flex justify-between ${strong ? "border-t border-line pt-2 text-base font-semibold" : ""}`}><dt className={strong ? "" : "text-muted"}>{k}</dt><dd className="tabular-nums">{v}</dd></div>
      ))}
    </dl>
  );
}

function DiscountTool() {
  const [mrp, setMrp] = useState("1000"), [cost, setCost] = useState("550"), [off, setOff] = useState("20");
  const sell = n(mrp) * (1 - n(off) / 100);
  const profit = sell - n(cost);
  return (
    <Tool icon={Percent} title="Discount profit calculator">
      <div className="grid grid-cols-3 gap-3">
        <Field label="Price (₹)"><Input value={mrp} onChange={(e) => setMrp(e.target.value)} inputMode="decimal" /></Field>
        <Field label="Your cost (₹)"><Input value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" /></Field>
        <Field label="Discount %"><Input value={off} onChange={(e) => setOff(e.target.value)} inputMode="decimal" /></Field>
      </div>
      <Result rows={[["Selling price", inr(sell)], ["Margin", `${sell ? Math.round((profit / sell) * 100) : 0}%`], ["Profit per piece", inr(profit), true]]} />
      {profit < 0 && <p className="mt-2 text-sm text-bad">You lose money at this discount.</p>}
    </Tool>
  );
}

function ResellerTool() {
  const [buy, setBuy] = useState("400"), [ship, setShip] = useState("60"), [margin, setMargin] = useState("35");
  const base = n(buy) + n(ship);
  const price = base / (1 - Math.min(n(margin), 95) / 100);
  return (
    <Tool icon={Calculator} title="Reseller price calculator">
      <div className="grid grid-cols-3 gap-3">
        <Field label="Buying price (₹)"><Input value={buy} onChange={(e) => setBuy(e.target.value)} inputMode="decimal" /></Field>
        <Field label="Shipping (₹)"><Input value={ship} onChange={(e) => setShip(e.target.value)} inputMode="decimal" /></Field>
        <Field label="Target margin %"><Input value={margin} onChange={(e) => setMargin(e.target.value)} inputMode="decimal" /></Field>
      </div>
      <Result rows={[["Total cost", inr(base)], ["Profit", inr(price - base)], ["Sell at", inr(Math.ceil(price / 10) * 10 - 1), true]]} />
    </Tool>
  );
}

function GstTool() {
  const [amt, setAmt] = useState("1180"), [rate, setRate] = useState("18"), [incl, setIncl] = useState(true);
  const r = n(rate) / 100;
  const taxable = incl ? n(amt) / (1 + r) : n(amt);
  const gst = taxable * r;
  return (
    <Tool icon={Receipt} title="GST calculator">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Amount (₹)"><Input value={amt} onChange={(e) => setAmt(e.target.value)} inputMode="decimal" /></Field>
        <Field label="GST rate">
          <select value={rate} onChange={(e) => setRate(e.target.value)} className="input">{["0", "3", "5", "12", "18", "28"].map((x) => <option key={x} value={x}>{x}%</option>)}</select>
        </Field>
      </div>
      <div className="mt-3 flex gap-1 rounded-full bg-sand p-1 text-sm">
        <button onClick={() => setIncl(true)} className={`flex-1 rounded-full py-1.5 ${incl ? "bg-white shadow-sm" : ""}`}>Price includes GST</button>
        <button onClick={() => setIncl(false)} className={`flex-1 rounded-full py-1.5 ${!incl ? "bg-white shadow-sm" : ""}`}>Add GST</button>
      </div>
      <Result rows={[["Taxable value", inr(taxable)], ["CGST", inr(gst / 2)], ["SGST", inr(gst / 2)], ["Total", inr(taxable + gst), true]]} />
    </Tool>
  );
}

function WhatsAppTool() {
  const [phone, setPhone] = useState(""), [msg, setMsg] = useState("Hi! I'd like to order:");
  const digits = phone.replace(/\D/g, "");
  const link = digits.length >= 10 ? `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}?text=${encodeURIComponent(msg)}` : "";
  return (
    <Tool icon={MessageCircle} title="WhatsApp order link maker">
      <div className="space-y-3">
        <Field label="Your WhatsApp number"><Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="98765 43210" /></Field>
        <Field label="Pre-filled message"><Input value={msg} onChange={(e) => setMsg(e.target.value)} /></Field>
      </div>
      {link ? (
        <div className="mt-4 flex items-center gap-2 rounded-xl bg-paper p-3">
          <code className="min-w-0 flex-1 truncate text-xs">{link}</code>
          <CopyButton text={link} />
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted">Enter your number to get a link buyers can tap to message you.</p>
      )}
    </Tool>
  );
}

export function SellerTools() {
  return (
    <div className="mt-10 grid gap-6 md:grid-cols-2">
      <DiscountTool />
      <ResellerTool />
      <GstTool />
      <WhatsAppTool />
    </div>
  );
}
