"use client";

export type RazorpayStart = {
  keyId: string;
  orderId: string;
  amount: number;
  name: string;
  prefill: { name: string; contact: string; email?: string };
};

type RazorpayResponse = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void; on: (e: string, cb: (r: unknown) => void) => void };
  }
}

function loadScript() {
  return new Promise<void>((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Couldn't load the payment window. Check your connection."));
    document.body.appendChild(s);
  });
}

/** Opens Razorpay Checkout and verifies the result on our server. Resolves true when paid. */
export async function payWithRazorpay(orderToken: string, rp: RazorpayStart, color: string): Promise<boolean> {
  await loadScript();
  return new Promise((resolve) => {
    const instance = new window.Razorpay!({
      key: rp.keyId,
      order_id: rp.orderId,
      amount: rp.amount,
      currency: "INR",
      name: rp.name,
      prefill: rp.prefill,
      theme: { color },
      handler: async (resp: RazorpayResponse) => {
        const res = await fetch(`/api/public/orders/${orderToken}/pay`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: "razorpay-verify", ...resp }),
        });
        resolve(res.ok);
      },
      modal: { ondismiss: () => resolve(false) },
    });
    instance.open();
  });
}
