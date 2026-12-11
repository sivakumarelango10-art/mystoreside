"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ImagePlus, Loader2, PartyPopper, X } from "lucide-react";
import { api, rupeesToPaise, uploadImage } from "@/lib/client";
import { Button, Field, Input, Logo } from "@/components/ui";
import { CopyButton } from "@/components/copy-button";
import { cn, slugify, whatsappLink } from "@/lib/utils";
import { SincCredit } from "@/components/brand";
import { Img } from "@/components/img";

const NICHES = ["Fashion", "Jewellery", "Sarees", "Beauty", "Home decor", "Candles", "Food & bakes", "Handmade", "Kids", "Other"];

export function Onboarding({ firstName, appUrl }: { firstName: string; appUrl: string }) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugState, setSlugState] = useState<{ checking: boolean; available: boolean | null; reason: string | null }>({ checking: false, available: null, reason: null });
  const [niche, setNiche] = useState<string | null>(null);
  const [whatsapp, setWhatsapp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [product, setProduct] = useState({ name: "", price: "", stock: "10", image: "" });
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const url = `${appUrl}/s/${slug}`;

  useEffect(() => {
    if (!slugTouched) setSlug(slugify(name).slice(0, 40));
  }, [name, slugTouched]);

  useEffect(() => {
    if (slug.length < 3) return setSlugState({ checking: false, available: null, reason: slug ? "At least 3 characters" : null });
    setSlugState((s) => ({ ...s, checking: true }));
    const t = setTimeout(async () => {
      const r = await api<{ available: boolean; reason: string | null }>(`/api/stores/check-slug?slug=${encodeURIComponent(slug)}`).catch(() => null);
      setSlugState({ checking: false, available: r?.available ?? null, reason: r?.reason ?? null });
    }, 350);
    return () => clearTimeout(t);
  }, [slug]);

  async function createStore(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/api/stores", { body: { name, slug, niche, whatsapp: whatsapp || null } });
      setStep(2);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function addProduct(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/api/products", {
        body: { name: product.name, price: rupeesToPaise(product.price) ?? 0, stock: Number(product.stock) || 0, images: product.image ? [product.image] : [] },
      });
      setStep(3);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-dvh bg-paper">
      <header className="flex items-center justify-between px-6 py-5">
        <div className="flex flex-col gap-1">
          <Logo />
          <SincCredit className="pl-10" />
        </div>
        <div className="flex items-center gap-2 text-sm text-muted">
          {[1, 2, 3].map((n) => <span key={n} className={cn("h-1.5 w-8 rounded-full", n <= step ? "bg-brand" : "bg-line")} />)}
        </div>
      </header>
      <main className="mx-auto max-w-lg px-6 py-8">
        {step === 1 && (
          <form onSubmit={createStore} className="space-y-6">
            <div>
              <p className="text-sm font-semibold text-brand">Hi {firstName} 👋</p>
              <h1 className="h-display mt-2 text-4xl">What's your store called?</h1>
              <p className="mt-2 text-muted">You can change the name any time.</p>
            </div>
            <Field label="Store name"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Threads & Co." required minLength={2} maxLength={60} autoFocus /></Field>
            <Field
              label="Your store link"
              error={slugState.available === false ? slugState.reason : slug.length > 0 && slug.length < 3 ? slugState.reason : null}
              hint={slugState.available ? "Nice — it's yours." : "Lowercase letters, numbers and dashes."}
            >
              <div className="flex items-center overflow-hidden rounded-xl border border-line bg-white focus-within:border-ink">
                <span className="pl-3 text-sm text-muted">{appUrl.replace(/^https?:\/\//, "")}/s/</span>
                <input
                  value={slug}
                  onChange={(e) => { setSlugTouched(true); setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "")); }}
                  className="min-w-0 flex-1 bg-transparent py-2.5 pr-2 outline-none"
                  maxLength={40}
                  aria-invalid={slugState.available === false}
                />
                <span className="pr-3">
                  {slugState.checking ? <Loader2 className="size-4 animate-spin text-muted" /> : slugState.available ? <Check className="size-4 text-ok" /> : slugState.available === false ? <X className="size-4 text-bad" /> : null}
                </span>
              </div>
            </Field>
            <div>
              <span className="label">What do you sell?</span>
              <div className="flex flex-wrap gap-2">
                {NICHES.map((n) => (
                  <button key={n} type="button" onClick={() => setNiche(n === niche ? null : n)} className={cn("rounded-full border px-3.5 py-1.5 text-sm", niche === n ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40")}>{n}</button>
                ))}
              </div>
            </div>
            <Field label="WhatsApp number for order alerts" hint="Buyers can also message you from your store."><Input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} inputMode="tel" placeholder="98765 43210" /></Field>
            {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
            <Button type="submit" variant="brand" size="lg" className="w-full" loading={busy} disabled={!slugState.available || name.trim().length < 2}>Create my store</Button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={addProduct} className="space-y-6">
            <div>
              <h1 className="h-display text-4xl">Add your first product</h1>
              <p className="mt-2 text-muted">Just the basics. You can add sizes, more photos and a description later.</p>
            </div>
            <button type="button" onClick={() => fileRef.current?.click()} className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-line bg-white text-muted hover:border-ink/30">
              {uploading ? <Loader2 className="size-6 animate-spin" /> : product.image ? <Img src={product.image} alt="" className="size-full object-cover" /> : <span className="flex flex-col items-center gap-2 text-sm"><ImagePlus className="size-7" /> Add a photo</span>}
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setUploading(true);
              try { const u = await uploadImage(f); setProduct((p) => ({ ...p, image: u })); } catch (err) { setError((err as Error).message); } finally { setUploading(false); }
            }} />
            <Field label="Product name"><Input value={product.name} onChange={(e) => setProduct({ ...product, name: e.target.value })} placeholder="Block-print cotton kurta" required minLength={2} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Price (₹)"><Input value={product.price} onChange={(e) => setProduct({ ...product, price: e.target.value })} inputMode="decimal" placeholder="899" required /></Field>
              <Field label="In stock"><Input value={product.stock} onChange={(e) => setProduct({ ...product, stock: e.target.value })} inputMode="numeric" /></Field>
            </div>
            {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
            <div className="flex gap-3">
              <Button type="button" variant="ghost" size="lg" onClick={() => setStep(3)}>Skip</Button>
              <Button type="submit" variant="brand" size="lg" className="flex-1" loading={busy} disabled={uploading}>Add product</Button>
            </div>
          </form>
        )}

        {step === 3 && (
          <div className="space-y-6 text-center">
            <PartyPopper className="mx-auto size-12 text-brand" />
            <h1 className="h-display text-4xl">{name} is live!</h1>
            <p className="text-muted">Share this link in your Instagram bio and WhatsApp status. Orders will show up in your dashboard.</p>
            <div className="flex items-center gap-2 rounded-2xl border border-line bg-white p-3 text-left">
              <code className="min-w-0 flex-1 truncate text-sm">{url.replace(/^https?:\/\//, "")}</code>
              <CopyButton text={url} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <a href={whatsappLink("", `Shop from ${name} here 👉 ${url}`)} target="_blank" rel="noreferrer" className="flex h-12 items-center justify-center rounded-full bg-[#25D366] font-semibold text-white">Share on WhatsApp</a>
              <a href={url} target="_blank" rel="noreferrer" className="flex h-12 items-center justify-center rounded-full border border-line bg-white font-semibold">View my store</a>
            </div>
            <Button variant="primary" size="lg" className="w-full" onClick={() => { router.push("/dashboard"); router.refresh(); }}>Go to my dashboard</Button>
          </div>
        )}
      </main>
    </div>
  );
}
