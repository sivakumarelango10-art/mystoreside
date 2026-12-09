"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, ImagePlus, Lock, Trash2 } from "lucide-react";
import { api, uploadImage } from "@/lib/client";
import { Wand2 } from "lucide-react";
import { Button, Card, CardHeader, Field, Input, Select, Textarea } from "@/components/ui";
import { useToast } from "@/components/toast";
import { cn } from "@/lib/utils";

type S = {
  name: string; tagline: string; about: string; logoUrl: string; themeColor: string; accentColor: string; fontStyle: string; layout: string;
  announcement: string; whatsapp: string; email: string; instagram: string; facebook: string; seoTitle: string; seoDescription: string;
  returnPolicy: string; shippingPolicy: string; privacyPolicy: string; termsPolicy: string;
};
type BannerT = { id: string; title: string; subtitle: string | null; imageUrl: string | null; ctaLabel: string | null; ctaUrl: string | null; active: boolean };

const SWATCHES = ["#E8590C", "#D6336C", "#7048E8", "#1C7ED6", "#0C8599", "#2B8A3E", "#5C940D", "#E67700", "#212529", "#A61E4D"];
const TABS = [
  { key: "brand", label: "Brand & theme" },
  { key: "banners", label: "Banners" },
  { key: "policies", label: "Policies" },
  { key: "contact", label: "Contact & SEO" },
] as const;

export function StorefrontSettings({ store, banners, canTheme, url, ai }: { store: S; banners: BannerT[]; canTheme: boolean; url: string; ai?: { credits: number; categories: string[] } | null }) {
  const [credits, setCredits] = useState(ai?.credits ?? 0);
  const [seoWriting, setSeoWriting] = useState(false);
  async function writeSeo() {
    setSeoWriting(true);
    try {
      const r = await api<{ title: string; description: string; remaining: number }>("/api/ai/write", { body: { task: "store_seo", storeName: s.name, about: [s.tagline, s.about].filter(Boolean).join(". ").slice(0, 2000) || undefined, categories: ai?.categories } });
      setS((p) => ({ ...p, seoTitle: r.title, seoDescription: r.description }));
      setCredits(r.remaining);
      toast(`Written · review it, then save. ${r.remaining} AI credits left.`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't write", "error");
    } finally {
      setSeoWriting(false);
    }
  }
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("brand");
  const [s, setS] = useState(store);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const router = useRouter();
  const logoRef = useRef<HTMLInputElement>(null);
  const set = (k: keyof S) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setS((x) => ({ ...x, [k]: e.target.value }));

  async function save(keys: (keyof S)[]) {
    setBusy(true);
    try {
      const body: Record<string, unknown> = {};
      for (const k of keys) body[k] = s[k] === "" && k !== "name" ? null : s[k];
      await api("/api/stores", { method: "PATCH", body });
      toast("Saved — live on your store");
      router.refresh();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-sand p-1">
          {TABS.map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)} className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium", tab === t.key ? "bg-white shadow-sm" : "text-ink-2")}>
              {t.label}
            </button>
          ))}
        </div>
        <a href={url} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
          Preview store <ExternalLink className="size-4" />
        </a>
      </div>

      {tab === "brand" && (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <Card>
            <CardHeader title="Brand" />
            <div className="space-y-4 p-5">
              <div className="flex items-center gap-4">
                <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl bg-sand">
                  {s.logoUrl ? <img src={s.logoUrl} alt="Logo" className="size-full object-cover" /> : <span className="font-display text-2xl font-bold text-muted">{s.name.slice(0, 1)}</span>}
                </div>
                <div className="flex gap-2">
                  <Button type="button" variant="secondary" size="sm" onClick={() => logoRef.current?.click()}><ImagePlus className="size-4" /> Upload logo</Button>
                  {s.logoUrl && <Button type="button" variant="ghost" size="sm" onClick={() => setS((x) => ({ ...x, logoUrl: "" }))}>Remove</Button>}
                </div>
                <input ref={logoRef} type="file" accept="image/*" hidden onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try { const u = await uploadImage(f); setS((x) => ({ ...x, logoUrl: u })); } catch (err) { toast((err as Error).message, "error"); }
                }} />
              </div>
              <Field label="Store name"><Input value={s.name} onChange={set("name")} maxLength={60} /></Field>
              <Field label="Tagline" hint="One line under your name, e.g. 'Handmade jhumkas from Jaipur'"><Input value={s.tagline} onChange={set("tagline")} maxLength={120} /></Field>
              <Field label="About your store"><Textarea value={s.about} onChange={set("about")} rows={4} maxLength={2000} /></Field>
              <Button variant="brand" loading={busy} onClick={() => save(["name", "tagline", "about", "logoUrl"])}>Save brand</Button>
            </div>
          </Card>
          <Card className="relative overflow-hidden bg-night text-mist">
            <div className="pointer-events-none absolute -right-16 -bottom-20 size-64 rounded-full bg-brand/30 blur-3xl" />
            <div className="relative flex h-full flex-col p-6">
              <Wand2 className="size-6 text-haldi" />
              <h2 className="mt-4 font-display text-2xl font-semibold">Design your store visually</h2>
              <p className="mt-2 text-sm text-mist/70">Colours, fonts, templates, homepage sections, pop-ups and more live in the store builder, with a live preview on phone and desktop.</p>
              <Link href="/builder" className="mt-6 inline-flex h-11 w-fit items-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white transition hover:bg-brand-dark active:scale-[0.97]">
                <Wand2 className="size-4" /> Open store builder
              </Link>
            </div>
          </Card>
        </div>
      )}

      {tab === "banners" && <BannerManager initial={banners} />}

      {tab === "policies" && (
        <Card>
          <CardHeader title="Store policies" description="Clear policies mean fewer DMs and more trust. Linked in your store footer." />
          <div className="grid gap-4 p-5 lg:grid-cols-2">
            <Field label="Returns & refunds"><Textarea value={s.returnPolicy} onChange={set("returnPolicy")} rows={6} /></Field>
            <Field label="Shipping & delivery"><Textarea value={s.shippingPolicy} onChange={set("shippingPolicy")} rows={6} /></Field>
            <Field label="Privacy"><Textarea value={s.privacyPolicy} onChange={set("privacyPolicy")} rows={6} /></Field>
            <Field label="Terms"><Textarea value={s.termsPolicy} onChange={set("termsPolicy")} rows={6} /></Field>
            <div><Button variant="brand" loading={busy} onClick={() => save(["returnPolicy", "shippingPolicy", "privacyPolicy", "termsPolicy"])}>Save policies</Button></div>
          </div>
        </Card>
      )}

      {tab === "contact" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="Contact & social" description="Buyers can reach you from the store." />
            <div className="space-y-4 p-5">
              <Field label="WhatsApp number" hint="Also where order alerts go."><Input value={s.whatsapp} onChange={set("whatsapp")} inputMode="tel" placeholder="98765 43210" /></Field>
              <Field label="Email"><Input value={s.email} onChange={set("email")} type="email" /></Field>
              <Field label="Instagram handle"><Input value={s.instagram} onChange={set("instagram")} placeholder="yourbrand" /></Field>
              <Field label="Facebook page URL"><Input value={s.facebook} onChange={set("facebook")} /></Field>
              <Button variant="brand" loading={busy} onClick={() => save(["whatsapp", "email", "instagram", "facebook"])}>Save contact</Button>
            </div>
          </Card>
          <Card>
            <CardHeader title="Search & link previews" description="What Google and WhatsApp link previews show." />
            <div className="space-y-4 p-5">
              <Field label="Title" hint={`${s.seoTitle.length}/70`}><Input value={s.seoTitle} onChange={set("seoTitle")} maxLength={70} placeholder={s.name} /></Field>
              <Field label="Description" hint={`${s.seoDescription.length}/170`}><Textarea value={s.seoDescription} onChange={set("seoDescription")} maxLength={170} rows={3} /></Field>
              <div className="rounded-xl border border-line p-3">
                <div className="truncate text-xs text-muted">{url.replace(/^https?:\/\//, "")}</div>
                <div className="truncate font-medium text-sky-800">{s.seoTitle || s.name}</div>
                <div className="line-clamp-2 text-sm text-muted">{s.seoDescription || s.tagline || `Shop ${s.name} online.`}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="brand" loading={busy} onClick={() => save(["seoTitle", "seoDescription"])}>Save SEO</Button>
                {ai && <Button variant="secondary" loading={seoWriting} disabled={credits < 1} onClick={writeSeo}><Wand2 className="size-4" /> Write with AI · uses 1 of {credits} credits</Button>}
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

function BannerManager({ initial }: { initial: BannerT[] }) {
  const router = useRouter();
  const toast = useToast();
  const ref = useRef<HTMLInputElement>(null);
  const [f, setF] = useState({ title: "", subtitle: "", imageUrl: "", ctaLabel: "Shop now", ctaUrl: "" });
  const [busy, setBusy] = useState(false);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/banners", { body: { ...f, subtitle: f.subtitle || null, imageUrl: f.imageUrl || null, ctaUrl: f.ctaUrl || null, ctaLabel: f.ctaLabel || null } });
      setF({ title: "", subtitle: "", imageUrl: "", ctaLabel: "Shop now", ctaUrl: "" });
      router.refresh();
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <Card>
        <CardHeader title="Add a banner" description="Big slides at the top of your store. Wide images (1600×700) look best." />
        <form onSubmit={add} className="space-y-4 p-5">
          <button type="button" onClick={() => ref.current?.click()} className="flex aspect-[16/7] w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-line text-sm text-muted hover:border-ink/30">
            {f.imageUrl ? <img src={f.imageUrl} alt="" className="size-full object-cover" /> : <span className="flex items-center gap-2"><ImagePlus className="size-5" /> Upload image (optional)</span>}
          </button>
          <input ref={ref} type="file" accept="image/*" hidden onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try { const u = await uploadImage(file); setF((x) => ({ ...x, imageUrl: u })); } catch (err) { toast((err as Error).message, "error"); }
          }} />
          <Field label="Headline"><Input value={f.title} onChange={(e) => setF((x) => ({ ...x, title: e.target.value }))} placeholder="Festive edit is live" required maxLength={80} /></Field>
          <Field label="Subtext"><Input value={f.subtitle} onChange={(e) => setF((x) => ({ ...x, subtitle: e.target.value }))} placeholder="Handpicked sarees, ready to ship" maxLength={160} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Button"><Input value={f.ctaLabel} onChange={(e) => setF((x) => ({ ...x, ctaLabel: e.target.value }))} maxLength={30} /></Field>
            <Field label="Button link"><Input value={f.ctaUrl} onChange={(e) => setF((x) => ({ ...x, ctaUrl: e.target.value }))} placeholder="#products" maxLength={300} /></Field>
          </div>
          <Button type="submit" variant="brand" loading={busy}>Add banner</Button>
        </form>
      </Card>
      <Card>
        <CardHeader title={`${initial.length} of 6 banners`} />
        {initial.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted">No banners. Your store shows your name and tagline instead.</p>
        ) : (
          <ul className="divide-y divide-line">
            {initial.map((b) => (
              <li key={b.id} className="flex items-center gap-3 p-4">
                <div className="aspect-[16/7] w-28 shrink-0 overflow-hidden rounded-lg bg-sand">{b.imageUrl && <img src={b.imageUrl} alt="" className="size-full object-cover" />}</div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{b.title}</div>
                  <div className="truncate text-xs text-muted">{b.subtitle}</div>
                </div>
                <label className="flex items-center gap-1.5 text-xs">
                  <input type="checkbox" checked={b.active} className="accent-brand" onChange={async (e) => { await api(`/api/banners/${b.id}`, { method: "PATCH", body: { active: e.target.checked } }); router.refresh(); }} />
                  Show
                </label>
                <button onClick={async () => { if (confirm("Delete banner?")) { await api(`/api/banners/${b.id}`, { method: "DELETE" }); router.refresh(); } }} className="rounded-lg p-2 text-muted hover:bg-red-50 hover:text-bad" aria-label="Delete">
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
