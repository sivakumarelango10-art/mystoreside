"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Pause, Pencil, Play, Plus, Search, Trash2, Zap } from "lucide-react";
import { api } from "@/lib/client";
import { useToast } from "@/components/toast";
import { Button, Card, Field, Input } from "@/components/ui";
import { Segmented, Toggle } from "@/components/builder/fields";
import { formatINR, toPaise } from "@/lib/money";
import { cn, formatDate } from "@/lib/utils";

type Sale = {
  id: string; name: string; type: "PERCENT" | "FLAT"; value: number; scope: "ALL" | "CATEGORIES" | "PRODUCTS";
  categoryIds: string[]; productIds: string[]; startsAt: string; endsAt: string; active: boolean; showBanner: boolean;
};
type Draft = Omit<Sale, "id" | "value"> & { id?: string; value: string };

/** datetime-local works in the browser's own time zone, which is what a merchant expects to type. */
const toLocal = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
const blank = (): Draft => {
  const start = new Date(Math.ceil(Date.now() / 3_600_000) * 3_600_000);
  return { name: "", type: "PERCENT", value: "20", scope: "ALL", categoryIds: [], productIds: [], startsAt: start.toISOString(), endsAt: new Date(start.getTime() + 2 * 86_400_000).toISOString(), active: true, showBanner: true };
};

function status(s: Sale, now = Date.now()) {
  if (!s.active) return { label: "Paused", cls: "bg-sand text-ink-2" };
  if (new Date(s.endsAt).getTime() <= now) return { label: "Ended", cls: "bg-sand text-muted" };
  if (new Date(s.startsAt).getTime() > now) return { label: "Scheduled", cls: "bg-sky-50 text-sky-700" };
  return { label: "Live", cls: "bg-emerald-50 text-ok" };
}

export function SaleManager({ initial, categories, products }: { initial: Sale[]; categories: { id: string; name: string }[]; products: { id: string; name: string; price: number }[] }) {
  const toast = useToast();
  const [sales, setSales] = useState(initial);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d));

  const shown = useMemo(() => products.filter((p) => p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 60), [products, q]);
  const example = products[0];

  async function reload() {
    const r = await api<{ sales: Sale[] }>("/api/sales");
    setSales(r.sales);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setBusy(true);
    const value = draft.type === "PERCENT" ? Math.round(Number(draft.value)) : toPaise(draft.value);
    const body = { ...draft, value, id: undefined };
    try {
      await api(draft.id ? `/api/sales/${draft.id}` : "/api/sales", { method: draft.id ? "PUT" : "POST", body });
      toast(draft.id ? "Sale updated" : "Sale created");
      setDraft(null);
      await reload();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't save the sale", "error");
    } finally {
      setBusy(false);
    }
  }

  async function toggle(s: Sale) {
    await api(`/api/sales/${s.id}`, { method: "PUT", body: { ...s, active: !s.active } }).catch((e) => toast(e.message, "error"));
    await reload();
  }
  async function remove(s: Sale) {
    if (!confirm(`Delete “${s.name}”? Prices go back to normal straight away.`)) return;
    await api(`/api/sales/${s.id}`, { method: "DELETE" }).catch(() => null);
    toast("Sale deleted");
    await reload();
  }

  const preview = draft && example
    ? (() => {
        const v = draft.type === "PERCENT" ? Number(draft.value) : toPaise(draft.value || "0");
        const off = draft.type === "PERCENT" ? Math.floor((example.price * Math.min(90, v || 0)) / 100 / 100) * 100 : v;
        return { name: example.name, was: example.price, now: Math.max(Math.min(example.price, 100), example.price - (off || 0)) };
      })()
    : null;

  return (
    <div className="space-y-6">
      {!draft && (
        <div className="flex justify-end">
          <Button variant="brand" onClick={() => setDraft(blank())}><Plus className="size-4" /> New flash sale</Button>
        </div>
      )}

      <AnimatePresence>
        {draft && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}>
            <Card className="p-6">
              <form onSubmit={save} className="space-y-5">
                <h2 className="font-semibold">{draft.id ? "Edit sale" : "New flash sale"}</h2>
                <Field label="Name shoppers see"><Input value={draft.name} onChange={(e) => set("name", e.target.value)} placeholder="Diwali sale" maxLength={60} required /></Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <span className="label">Discount</span>
                    <div className="flex gap-2">
                      <div className="w-36"><Segmented label="Discount type" value={draft.type} onChange={(v) => set("type", v as Draft["type"])} options={[["PERCENT", "%"], ["FLAT", "₹ off"]]} /></div>
                      <Input type="number" min={1} max={draft.type === "PERCENT" ? 90 : undefined} step={draft.type === "PERCENT" ? 1 : "0.01"} value={draft.value} onChange={(e) => set("value", e.target.value)} required aria-label="Discount amount" />
                    </div>
                  </div>
                  {preview && (
                    <div className="rounded-2xl bg-sand px-4 py-3 text-sm">
                      <div className="text-xs text-muted">For example, {preview.name}</div>
                      <div className="mt-1"><span className="text-muted line-through">{formatINR(preview.was)}</span> <span className="font-semibold">{formatINR(preview.now)}</span></div>
                    </div>
                  )}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Starts"><Input type="datetime-local" value={toLocal(draft.startsAt)} onChange={(e) => e.target.value && set("startsAt", new Date(e.target.value).toISOString())} required /></Field>
                  <Field label="Ends"><Input type="datetime-local" value={toLocal(draft.endsAt)} onChange={(e) => e.target.value && set("endsAt", new Date(e.target.value).toISOString())} required /></Field>
                </div>
                <div>
                  <span className="label">Applies to</span>
                  <Segmented label="Applies to" value={draft.scope} onChange={(v) => set("scope", v as Draft["scope"])} options={[["ALL", "Everything"], ["CATEGORIES", "Categories"], ["PRODUCTS", "Products"]]} />
                </div>
                {draft.scope === "CATEGORIES" && (
                  <div className="flex flex-wrap gap-2">
                    {categories.length === 0 && <p className="text-sm text-muted">You don't have categories yet.</p>}
                    {categories.map((c) => {
                      const on = draft.categoryIds.includes(c.id);
                      return (
                        <button type="button" key={c.id} aria-pressed={on} onClick={() => set("categoryIds", on ? draft.categoryIds.filter((x) => x !== c.id) : [...draft.categoryIds, c.id])} className={cn("rounded-full border px-3 py-1.5 text-sm", on ? "border-brand bg-brand-soft font-semibold text-brand-dark" : "border-line hover:border-ink/30")}>
                          {c.name}
                        </button>
                      );
                    })}
                  </div>
                )}
                {draft.scope === "PRODUCTS" && (
                  <div className="rounded-2xl border border-line">
                    <label className="flex items-center gap-2 border-b border-line px-3">
                      <Search className="size-4 text-muted" />
                      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className="h-10 flex-1 bg-transparent text-sm outline-none" />
                      <span className="text-xs text-muted">{draft.productIds.length} picked</span>
                    </label>
                    <ul className="max-h-64 divide-y divide-line overflow-y-auto">
                      {shown.map((p) => {
                        const on = draft.productIds.includes(p.id);
                        return (
                          <li key={p.id}>
                            <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-sand/60">
                              <input type="checkbox" className="size-4 accent-[var(--color-brand)]" checked={on} onChange={() => set("productIds", on ? draft.productIds.filter((x) => x !== p.id) : [...draft.productIds, p.id])} />
                              <span className="flex-1 truncate">{p.name}</span>
                              <span className="tabular-nums text-muted">{formatINR(p.price)}</span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
                <Toggle label="Countdown bar on the store" hint="A slim bar above your header, counting down to the end of the sale." checked={draft.showBanner} onChange={(v) => set("showBanner", v)} />
                <div className="flex gap-2">
                  <Button type="submit" variant="brand" loading={busy}>{draft.id ? "Save sale" : "Create sale"}</Button>
                  <Button type="button" variant="ghost" onClick={() => setDraft(null)}>Cancel</Button>
                </div>
              </form>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <Card className="overflow-hidden">
        {sales.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Zap className="mx-auto size-8 text-haldi" />
            <h2 className="mt-3 font-semibold">No sales yet</h2>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted">Set one up for a festival, a weekend drop or clearing old stock. It starts and stops on its own.</p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {sales.map((s) => {
              const st = status(s);
              return (
                <li key={s.id} className="flex flex-wrap items-center gap-3 px-6 py-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{s.name}</span>
                      <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", st.cls)}>{st.label}</span>
                    </div>
                    <div className="mt-0.5 text-xs text-muted">
                      {s.type === "PERCENT" ? `${s.value}% off` : `${formatINR(s.value)} off`} {s.scope === "ALL" ? "everything" : s.scope === "CATEGORIES" ? `${s.categoryIds.length} categor${s.categoryIds.length === 1 ? "y" : "ies"}` : `${s.productIds.length} product${s.productIds.length === 1 ? "" : "s"}`}, {formatDate(s.startsAt, true)} to {formatDate(s.endsAt, true)}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    {st.label !== "Ended" && (
                      <Button size="sm" variant="ghost" onClick={() => toggle(s)}>{s.active ? <><Pause className="size-4" /> Pause</> : <><Play className="size-4" /> Resume</>}</Button>
                    )}
                    <Button size="sm" variant="secondary" onClick={() => setDraft({ ...s, value: s.type === "PERCENT" ? String(s.value) : String(s.value / 100) })}><Pencil className="size-4" /> Edit</Button>
                    <button onClick={() => remove(s)} className="rounded-full p-2 text-muted hover:bg-red-50 hover:text-bad" aria-label={`Delete ${s.name}`}><Trash2 className="size-4" /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
