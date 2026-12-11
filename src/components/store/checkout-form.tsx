"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Banknote, CreditCard, Lock, QrCode, Tag, X } from "lucide-react";
import { useCart, track } from "./cart";
import { useQuote } from "./use-quote";
import { payWithRazorpay, type RazorpayStart } from "./razorpay";
import { formatINR } from "@/lib/money";
import { cn } from "@/lib/utils";
import { storePrimaryColor } from "@/lib/client";
import { Img } from "@/components/img";

const STATES = ["Andaman and Nicobar Islands","Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chandigarh","Chhattisgarh","Dadra and Nagar Haveli and Daman and Diu","Delhi","Goa","Gujarat","Haryana","Himachal Pradesh","Jammu and Kashmir","Jharkhand","Karnataka","Kerala","Ladakh","Lakshadweep","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Puducherry","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal"];

type Method = "UPI" | "RAZORPAY" | "COD";

type Prefill = Partial<Record<"customerName" | "phone" | "email" | "addressLine1" | "addressLine2" | "city" | "state" | "pincode", string>>;

export function CheckoutForm({ base, payments, storeName, prefill, signedInAs }: { base: string; payments: { upi: boolean; cod: boolean; razorpay: boolean }; storeName: string; prefill?: Prefill; signedInAs?: string | null }) {
  const cart = useCart();
  const router = useRouter();
  const [coupon, setCoupon] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const { quote, loading } = useQuote(coupon);
  const methods = ([["UPI", payments.upi], ["RAZORPAY", payments.razorpay], ["COD", payments.cod]] as const).filter(([, on]) => on).map(([m]) => m);
  const [method, setMethod] = useState<Method>(methods[0] ?? "COD");
  const [f, setF] = useState({ customerName: "", phone: "", email: "", addressLine1: "", addressLine2: "", city: "", state: "", pincode: "", note: "", ...prefill });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("sh_addr") ?? "null");
      // An address saved on this device wins, but a signed-in shopper keeps their account email so the order shows up in their account.
      if (saved) setF((x) => ({ ...x, ...saved, note: "", ...(signedInAs ? { email: signedInAs } : {}) }));
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (cart.ready && cart.items.length && !started.current) {
      started.current = true;
      track(cart.slug, "CHECKOUT_START", cart.visitorId, cart.source);
    }
  }, [cart.ready, cart.items.length, cart.slug, cart.visitorId, cart.source]);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setF((x) => ({ ...x, [k]: e.target.value }));
    setErrors((x) => ({ ...x, [k]: "" }));
  };
  const saveContact = () => {
    const phone = f.phone.replace(/\D/g, "");
    if (phone.length >= 10) cart.syncContact({ customerName: f.customerName, phone, email: f.email || undefined });
  };

  function validate() {
    const e: Record<string, string> = {};
    if (f.customerName.trim().length < 2) e.customerName = "Enter your full name";
    if (!/^[6-9]\d{9}$/.test(f.phone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, ""))) e.phone = "Enter a 10-digit mobile number";
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) e.email = "Check your email";
    if (f.addressLine1.trim().length < 5) e.addressLine1 = "Enter house no. and street";
    if (f.city.trim().length < 2) e.city = "Enter city";
    if (!f.state) e.state = "Choose state";
    if (!/^\d{6}$/.test(f.pincode)) e.pincode = "6-digit pincode";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function place(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!validate()) return;
    setPlacing(true);
    try {
      const res = await fetch(`/api/public/${cart.slug}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...f,
          email: f.email || null,
          addressLine2: f.addressLine2 || null,
          note: f.note || null,
          items: cart.items.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
          couponCode: quote?.couponCode ?? null,
          paymentMethod: method,
          cartToken: cart.token,
          source: cart.source,
        }),
      });
      const data = (await res.json()) as { token?: string; razorpay?: RazorpayStart; razorpayError?: boolean; error?: string };
      if (!res.ok || !data.token) {
        setFormError(data.error ?? "Couldn't place the order. Please try again.");
        setPlacing(false);
        return;
      }
      const { note: _note, ...addr } = f;
      localStorage.setItem("sh_addr", JSON.stringify(addr));
      cart.clear();
      if (data.razorpay) {
        const color = storePrimaryColor();
        await payWithRazorpay(data.token, data.razorpay, color).catch(() => false);
      }
      router.push(`${base}/order/${data.token}?new=1`);
    } catch {
      setFormError("Network problem. Check your connection and try again.");
      setPlacing(false);
    }
  }

  if (!cart.ready) return <div className="py-24 text-center text-muted">Loading…</div>;
  if (cart.items.length === 0 && !placing) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-store text-2xl font-bold">Your cart is empty</h1>
        <Link href={base} className="sf-btn mt-6 inline-flex h-12 items-center px-8 font-semibold">Browse products</Link>
      </div>
    );
  }

  const inputCls = (k: string) => cn("input h-12 rounded-xl", errors[k] && "border-bad");
  const Err = ({ k }: { k: string }) => (errors[k] ? <span className="mt-1 block text-xs text-bad">{errors[k]}</span> : null);
  const METHOD_UI: Record<Method, { icon: typeof QrCode; title: string; body: string }> = {
    UPI: { icon: QrCode, title: "UPI", body: "GPay, PhonePe, Paytm or any UPI app" },
    RAZORPAY: { icon: CreditCard, title: "Card, netbanking or wallet", body: "Secure payment by Razorpay" },
    COD: { icon: Banknote, title: "Cash on delivery", body: "Pay when your order arrives" },
  };

  return (
    <form onSubmit={place} noValidate className="mx-auto max-w-5xl px-4 pt-8 sm:px-5">
      <h1 className="font-store text-3xl font-bold">Checkout</h1>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted"><Lock className="size-3.5" /> No account needed. Your details go only to {storeName.replace(/\.$/, "")}.</p>
      <div className="mt-6 grid gap-8 md:grid-cols-[1.5fr_1fr]">
        <div className="space-y-8">
          <section>
            <h2 className="mb-3 font-semibold">Contact</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="sm:col-span-2"><span className="sr-only">Full name</span><input autoComplete="name" placeholder="Full name" value={f.customerName} onChange={set("customerName")} onBlur={saveContact} className={inputCls("customerName")} /><Err k="customerName" /></label>
              <label><span className="sr-only">Mobile</span><input autoComplete="tel-national" inputMode="tel" placeholder="Mobile number (for delivery updates)" value={f.phone} onChange={set("phone")} onBlur={saveContact} className={inputCls("phone")} /><Err k="phone" /></label>
              <label><span className="sr-only">Email</span><input autoComplete="email" type="email" placeholder="Email (optional)" value={f.email} onChange={set("email")} onBlur={saveContact} className={inputCls("email")} /><Err k="email" />
                {signedInAs && <span className="sf-muted mt-1 block text-xs">{f.email.trim().toLowerCase() === signedInAs ? "This order will show in your account." : `Use ${signedInAs} to see this order in your account.`}</span>}
              </label>
            </div>
          </section>
          <section>
            <h2 className="mb-3 font-semibold">Delivery address</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="sm:col-span-2"><input autoComplete="address-line1" placeholder="House / flat no., building, street" value={f.addressLine1} onChange={set("addressLine1")} className={inputCls("addressLine1")} /><Err k="addressLine1" /></label>
              <label className="sm:col-span-2"><input autoComplete="address-line2" placeholder="Area, landmark (optional)" value={f.addressLine2} onChange={set("addressLine2")} className={inputCls("addressLine2")} /></label>
              <label><input autoComplete="postal-code" inputMode="numeric" maxLength={6} placeholder="Pincode" value={f.pincode} onChange={set("pincode")} className={inputCls("pincode")} /><Err k="pincode" /></label>
              <label><input autoComplete="address-level2" placeholder="City" value={f.city} onChange={set("city")} className={inputCls("city")} /><Err k="city" /></label>
              <label className="sm:col-span-2">
                <select autoComplete="address-level1" value={f.state} onChange={set("state")} className={inputCls("state")}>
                  <option value="">State</option>
                  {STATES.map((s) => <option key={s}>{s}</option>)}
                </select>
                <Err k="state" />
              </label>
              <label className="sm:col-span-2"><textarea placeholder="Note for the seller (optional)" value={f.note} onChange={set("note")} maxLength={300} rows={2} className="input rounded-xl" /></label>
            </div>
          </section>
          <section>
            <h2 className="mb-3 font-semibold">Payment</h2>
            {methods.length === 0 ? (
              <p className="rounded-xl bg-amber-50 p-4 text-sm text-warn">This store hasn't set up payments yet. Please message the seller.</p>
            ) : (
              <div className="space-y-2">
                {methods.map((m) => {
                  const u = METHOD_UI[m];
                  return (
                    <label key={m} className={cn("flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition", method === m ? "border-black ring-1 ring-black" : "border-black/10 hover:border-black/30")}>
                      <input type="radio" name="method" checked={method === m} onChange={() => setMethod(m)} className="size-4 accent-black" />
                      <u.icon className="size-5 text-ink-2" />
                      <div>
                        <div className="font-medium">{u.title}</div>
                        <div className="text-xs text-muted">{u.body}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <aside className="h-fit space-y-4 sf-surface rounded-3xl p-6 md:sticky md:top-24">
          <ul className="space-y-3">
            {(quote?.lines ?? cart.items.map((i) => ({ ...i, lineTotal: i.price * i.quantity }))).map((l) => (
              <li key={`${l.productId}:${l.variantId}`} className="flex gap-3 text-sm">
                <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-white">
                  {l.imageUrl && <Img src={l.imageUrl} alt="" className="size-full object-cover" />}
                  <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-black text-[10px] font-bold text-white">{l.quantity}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="line-clamp-2">{l.name}</div>
                  {l.variantName && <div className="text-xs text-muted">{l.variantName}</div>}
                </div>
                <div className="text-right tabular-nums">
                  {"listPrice" in l && typeof l.listPrice === "number" ? <div className="sf-muted text-xs line-through">{formatINR(l.listPrice * l.quantity)}</div> : null}
                  {formatINR(l.lineTotal)}
                </div>
              </li>
            ))}
          </ul>
          {quote?.issues.map((m) => <p key={m} className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-warn">{m}</p>)}
          {coupon && quote?.couponCode ? (
            <div className="flex items-center justify-between rounded-xl border border-dashed border-ok/40 bg-white px-3 py-2 text-sm">
              <span className="flex items-center gap-2 text-ok"><Tag className="size-4" /> <b>{quote.couponCode}</b> applied</span>
              <button type="button" onClick={() => { setCoupon(null); setCouponInput(""); }} aria-label="Remove coupon"><X className="size-4" /></button>
            </div>
          ) : (
            <div>
              <div className="flex gap-2">
                <input value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} placeholder="Coupon code" className="input h-11 rounded-xl font-mono uppercase" />
                <button type="button" onClick={() => setCoupon(couponInput.trim() || null)} disabled={!couponInput.trim()} className="rounded-xl bg-black px-4 text-sm font-semibold text-white disabled:opacity-40">Apply</button>
              </div>
              {coupon && quote?.couponError && <p className="mt-1.5 text-xs text-bad">{quote.couponError}</p>}
            </div>
          )}
          <dl className="space-y-2 border-t border-black/10 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{formatINR(quote?.subtotal ?? cart.subtotal)}</dd></div>
            {quote && quote.discount > 0 && <div className="flex justify-between text-ok"><dt>Discount</dt><dd className="tabular-nums">−{formatINR(quote.discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd className="tabular-nums">{loading ? "…" : quote?.shipping ? formatINR(quote.shipping) : "Free"}</dd></div>
            {quote && quote.tax > 0 && !quote.taxInclusive && <div className="flex justify-between"><dt className="text-muted">GST</dt><dd className="tabular-nums">{formatINR(quote.tax)}</dd></div>}
            <div className="flex justify-between border-t border-black/10 pt-3 text-lg font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatINR(quote?.total ?? cart.subtotal)}</dd></div>
            {quote && quote.tax > 0 && quote.taxInclusive && <p className="text-right text-xs text-muted">Includes {formatINR(quote.tax)} GST</p>}
            {quote && quote.saleSavings > 0 && <p className="text-right text-xs font-semibold text-ok">You save {formatINR(quote.saleSavings)} in the {quote.saleNames.join(" and ")}</p>}
          </dl>
          {formError && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-bad">{formError}</p>}
          <button type="submit" disabled={placing || loading || methods.length === 0} className="sf-btn flex h-13 w-full items-center justify-center gap-2 text-base font-semibold disabled:opacity-50">
            {placing && <span className="size-4 animate-spin rounded-full border-2 border-white border-r-transparent" />}
            {method === "COD" ? "Place order" : `Pay ${formatINR(quote?.total ?? cart.subtotal)}`}
          </button>
          <p className="sf-muted text-center text-xs leading-relaxed">
            By placing this order you agree to this store&apos;s <Link href={`${base}/policy/terms`} className="underline underline-offset-2">terms</Link>. The seller uses your details to deliver it, as set out in their{" "}
            <Link href={`${base}/policy/privacy`} className="underline underline-offset-2">privacy policy</Link> and Storehub&apos;s <a href="/privacy" className="underline underline-offset-2">Privacy Policy</a>.
          </p>
        </aside>
      </div>
    </form>
  );
}
