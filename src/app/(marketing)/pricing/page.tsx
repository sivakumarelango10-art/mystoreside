import { Check, Minus } from "lucide-react";
import { PLANS, planOrder, limitLabel } from "@/lib/plans";
import { formatINR } from "@/lib/money";
import { LinkButton } from "@/components/ui";

export const metadata = { title: "Pricing" };

const ROWS: [string, (p: (typeof PLANS)[keyof typeof PLANS]) => string | boolean][] = [
  ["Products", (p) => limitLabel(p.products)],
  ["Orders per month", (p) => limitLabel(p.ordersPerMonth)],
  ["Categories", (p) => limitLabel(p.categories)],
  ["Photos per product", (p) => String(p.photosPerProduct)],
  ["AI descriptions / month", (p) => String(p.aiCredits)],
  ["UPI, COD & Razorpay checkout", () => true],
  ["Order alerts & low-stock alerts", () => true],
  ["Shipping labels", () => true],
  ["Abandoned cart list", () => true],
  ["Coupons", (p) => p.coupons],
  ["WhatsApp cart nudges", (p) => p.cartNudges],
  ["Bulk CSV import", (p) => p.csvImport],
  ["Weight-based shipping", (p) => p.weightShipping],
  ["Full analytics (funnel, channels, 90 days)", (p) => p.advancedAnalytics],
  ["Visual store builder, 5 templates, media library", () => true],
  ["Sale countdowns, pop-ups and custom CSS", (p) => p.themeCustomization],
  ["Commission on sales", () => "0%"],
];

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-16">
      <div className="text-center">
        <h1 className="h-display text-5xl sm:text-6xl">One flat price. Every rupee of sales is yours.</h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-muted">Start free, upgrade when orders pick up. Yearly plans save up to 25%.</p>
      </div>
      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {planOrder.map((id) => {
          const p = PLANS[id];
          return (
            <div key={id} className={`card flex flex-col p-7 ${id === "GROWTH" ? "border-brand ring-2 ring-brand" : ""}`}>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold">{p.name}</h2>
                {id === "GROWTH" && <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs font-bold text-white">Most popular</span>}
              </div>
              <p className="mt-1 text-sm text-muted">{p.blurb}</p>
              <div className="mt-6 font-display text-5xl font-bold">{p.monthly ? formatINR(p.monthly) : "₹0"}<span className="text-base font-normal text-muted">/month</span></div>
              <div className="mt-1 h-5 text-sm text-muted">{p.yearly ? `or ${formatINR(p.yearly)}/year` : "Free forever"}</div>
              <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                {p.highlights.map((h) => <li key={h} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-ok" />{h}</li>)}
              </ul>
              <LinkButton href="/signup" variant={id === "GROWTH" ? "brand" : "primary"} size="lg" className="mt-8">{id === "FREE" ? "Start free" : `Start with ${p.name}`}</LinkButton>
            </div>
          );
        })}
      </div>
      <div className="card mt-12 overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-line bg-sand text-left">
              <th className="p-4 font-semibold">Compare plans</th>
              {planOrder.map((id) => <th key={id} className="p-4 text-center font-semibold">{PLANS[id].name}</th>)}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([label, fn]) => (
              <tr key={label} className="border-b border-line last:border-0">
                <td className="p-4">{label}</td>
                {planOrder.map((id) => {
                  const v = fn(PLANS[id]);
                  return <td key={id} className="p-4 text-center">{v === true ? <Check className="mx-auto size-5 text-ok" /> : v === false ? <Minus className="mx-auto size-4 text-muted" /> : <span className="font-medium">{v}</span>}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-6 text-center text-sm text-muted">Prices include GST. Payment gateway fees (if you use Razorpay) are charged by Razorpay.</p>
    </div>
  );
}
