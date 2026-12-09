"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Clock, Smartphone } from "lucide-react";
import { formatINR } from "@/lib/money";
import { payWithRazorpay, type RazorpayStart } from "./razorpay";
import { CopyButton } from "@/components/copy-button";

export function OrderPayment(props: {
  token: string;
  method: string;
  status: string;
  total: number;
  upi: { link: string; qr: string } | null;
  upiId: string | null;
  paymentRef: string | null;
}) {
  const router = useRouter();
  const [utr, setUtr] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function post(body: Record<string, unknown>) {
    const res = await fetch(`/api/public/orders/${props.token}/pay`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error ?? "Something went wrong");
    return data;
  }

  if (props.status === "AWAITING_CONFIRMATION") {
    return (
      <div className="mt-8 flex items-start gap-3 rounded-3xl border border-amber-200 bg-amber-50 p-5 text-sm">
        <Clock className="mt-0.5 size-5 shrink-0 text-warn" />
        <p>Thanks! The seller is checking your UPI payment{props.paymentRef && <> (ref <b className="font-mono">{props.paymentRef}</b>)</>}. You'll get a confirmation soon.</p>
      </div>
    );
  }

  if (props.method === "UPI" && props.upi) {
    return (
      <div className="mt-8 rounded-3xl border border-black/10 p-6">
        <div className="grid items-center gap-6 sm:grid-cols-[auto_1fr]">
          <img src={props.upi.qr} alt="UPI QR code" className="mx-auto size-48 rounded-2xl border border-black/10" />
          <div>
            <div className="text-sm text-muted">Pay with any UPI app</div>
            <div className="text-3xl font-bold">{formatINR(props.total)}</div>
            {props.upiId && <div className="mt-1 flex items-center gap-1 text-sm">to <code className="rounded bg-black/5 px-1.5">{props.upiId}</code><CopyButton text={props.upiId} /></div>}
            <a href={props.upi.link} className="btn-store mt-4 flex h-12 items-center justify-center gap-2 rounded-full font-semibold sm:hidden">
              <Smartphone className="size-4" /> Open UPI app
            </a>
            <p className="mt-3 text-xs text-muted">Scan the QR on another phone, or tap the button if you're on mobile. Pay the exact amount.</p>
          </div>
        </div>
        <form
          className="mt-6 border-t border-black/10 pt-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError(null);
            try {
              await post({ kind: "upi", utr: utr.trim() });
              router.refresh();
            } catch (err) {
              setError((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="text-sm font-semibold">After paying, enter the UPI reference number (UTR)</label>
          <div className="mt-2 flex gap-2">
            <input value={utr} onChange={(e) => setUtr(e.target.value)} inputMode="numeric" placeholder="12-digit UTR / transaction ID" className="input h-12 rounded-xl font-mono" required />
            <button disabled={busy || utr.trim().length < 8} className="btn-store h-12 shrink-0 rounded-xl px-5 font-semibold disabled:opacity-50">I've paid</button>
          </div>
          {error && <p className="mt-2 text-sm text-bad">{error}</p>}
        </form>
      </div>
    );
  }

  if (props.method === "RAZORPAY") {
    return (
      <div className="mt-8 rounded-3xl border border-black/10 p-6 text-center">
        <p className="text-sm text-muted">{props.status === "FAILED" ? "Your last payment attempt didn't go through." : "Your payment isn't complete yet."}</p>
        <button
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError(null);
            try {
              const { razorpay } = (await post({ kind: "razorpay-start" })) as { razorpay: RazorpayStart };
              const color = getComputedStyle(document.querySelector(".store")!).getPropertyValue("--store-primary").trim() || "#E8590C";
              await payWithRazorpay(props.token, razorpay, color);
              router.refresh();
            } catch (err) {
              setError((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
          className="btn-store mt-4 h-12 w-full rounded-full font-semibold disabled:opacity-50 sm:w-auto sm:px-10"
        >
          Pay {formatINR(props.total)} now
        </button>
        {error && <p className="mt-2 text-sm text-bad">{error}</p>}
      </div>
    );
  }
  return null;
}
