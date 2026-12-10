"use client";

import { useState } from "react";
import { Copy, Gift, Share2, Sparkles } from "lucide-react";
import { formatINR } from "@/lib/money";
import { pointsValue, redeemProblem } from "@/lib/loyalty-rules";

type Props = {
  token: string;
  /** Unused points coupons this shopper already has. */
  coupons: { code: string; value: number }[];
  storeName: string;
  shopUrl: string;
  loyalty: { points: number; pointValue: number; minRedeem: number; earnPer100: number; pending: number } | null;
  referral: { percent: number; reward: number; code: string | null } | null;
  /** Whether `pending` is for one order (order page) or all orders on the way (account page). */
  pendingScope?: "order" | "account";
};

/** Points balance, redeem-for-coupon, and the shopper's referral code, on their order page. */
export function RewardsCard({ token, coupons, storeName, shopUrl, loyalty, referral, pendingScope = "order" }: Props) {
  const [points, setPoints] = useState(loyalty?.points ?? 0);
  const [use, setUse] = useState(loyalty ? Math.max(loyalty.minRedeem, Math.min(points, loyalty.points)) : 0);
  const [coupon, setCoupon] = useState<{ code: string; value: number } | null>(null);
  const [refCode, setRefCode] = useState(referral?.code ?? null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  async function call(body: object) {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(`/api/public/orders/${token}/rewards`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error ?? "Something went wrong");
      return data;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      return null;
    } finally {
      setBusy(false);
    }
  }
  const copy = (text: string) => navigator.clipboard?.writeText(text).then(() => { setCopied(text); setTimeout(() => setCopied(null), 1500); });

  const problem = loyalty ? redeemProblem(points, use, loyalty.minRedeem) : null;
  const shareText = refCode && referral ? `I shop at ${storeName}. Use my code ${refCode} for ${referral.percent}% off your first order: ${shopUrl}` : "";

  return (
    <div className="mt-6 rounded-3xl border border-black/10 p-5 sm:p-6">
      <h2 className="flex items-center gap-2 font-semibold"><Gift className="size-5" /> Your rewards</h2>

      {loyalty && (
        <div className="mt-4">
          <div className="flex items-baseline justify-between gap-3">
            <div><span className="text-3xl font-bold tabular-nums">{points}</span> <span className="text-sm text-muted">points, worth {formatINR(pointsValue(points, loyalty.pointValue))}</span></div>
          </div>
          <p className="mt-1 text-xs text-muted">
            You earn {loyalty.earnPer100} points for every ₹100 you spend, once the order is delivered.
            {loyalty.pending > 0 && (pendingScope === "order" ? ` This order will add ${loyalty.pending} when it arrives.` : ` Orders on their way will add ${loyalty.pending} when they arrive.`)}
          </p>
          {coupons.filter((c) => c.code !== coupon?.code).length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
              Your codes:
              {coupons.filter((c) => c.code !== coupon?.code).map((c) => (
                <button key={c.code} onClick={() => copy(c.code)} className="rounded-full border border-black/15 px-3 py-1 font-mono font-semibold text-ink">{copied === c.code ? "Copied" : `${c.code} · ${formatINR(c.value)}`}</button>
              ))}
            </div>
          )}
          {coupon ? (
            <div className="mt-4 rounded-2xl bg-emerald-50 p-4 text-sm">
              <div className="font-semibold text-ok">{formatINR(coupon.value)} off your next order</div>
              <button onClick={() => copy(coupon.code)} className="mt-2 inline-flex items-center gap-2 rounded-full border border-black/15 bg-white px-4 py-2 font-mono font-semibold"><Copy className="size-4" /> {copied === coupon.code ? "Copied" : coupon.code}</button>
              <p className="mt-2 text-xs text-muted">Use it at checkout with this phone number. Valid for 6 months.</p>
            </div>
          ) : points >= loyalty.minRedeem ? (
            <div className="mt-4 flex flex-wrap items-end gap-3">
              <label className="text-sm">
                <span className="mb-1 block text-xs text-muted">Points to use</span>
                <input type="number" min={loyalty.minRedeem} max={points} step={10} value={use} onChange={(e) => setUse(Number(e.target.value))} className="h-11 w-32 rounded-xl border border-black/15 px-3 tabular-nums" />
              </label>
              <button disabled={busy || !!problem} onClick={async () => { const d = await call({ action: "redeem", points: use }); if (d) { setCoupon({ code: d.code, value: d.value }); setPoints((p) => p - use); } }} className="sf-btn h-11 px-5 text-sm font-semibold disabled:opacity-50">
                Get {formatINR(pointsValue(use || 0, loyalty.pointValue))} coupon
              </button>
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted">Collect {loyalty.minRedeem - points} more to unlock a coupon.</p>
          )}
        </div>
      )}

      {referral && (
        <div className={loyalty ? "mt-5 border-t border-black/10 pt-5" : "mt-4"}>
          <div className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="size-4" /> Give {referral.percent}% off, get {referral.reward} points</div>
          <p className="mt-1 text-xs text-muted">Friends get {referral.percent}% off their first order with your code. You get {referral.reward} points when their order is delivered.</p>
          {refCode ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={() => copy(refCode)} className="inline-flex items-center gap-2 rounded-full border border-black/15 px-4 py-2 font-mono text-sm font-semibold"><Copy className="size-4" /> {copied === refCode ? "Copied" : refCode}</button>
              <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-sm font-semibold text-white"><Share2 className="size-4" /> Share on WhatsApp</a>
            </div>
          ) : (
            <button disabled={busy} onClick={async () => { const d = await call({ action: "referral" }); if (d) setRefCode(d.code); }} className="sf-btn mt-3 h-11 px-5 text-sm font-semibold disabled:opacity-50">Get my referral code</button>
          )}
        </div>
      )}
      {error && <p className="mt-3 text-sm text-bad">{error}</p>}
    </div>
  );
}
