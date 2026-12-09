"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Mail, MailCheck, Pencil, Plus, Send, Sparkles, Trash2, Users } from "lucide-react";
import { api } from "@/lib/client";
import { useToast } from "@/components/toast";
import { Button, Card, Field, Input, Textarea } from "@/components/ui";
import { PRESETS, presetAudience, type Audience } from "@/lib/segments";
import { cn, formatDate } from "@/lib/utils";

type Campaign = {
  id: string; subject: string; body: string; audience: unknown; status: "DRAFT" | "SENDING" | "SENT" | "CANCELED";
  recipientCount: number; sentCount: number; failedCount: number; createdAt: string; sentAt: string | null;
};
type Draft = { id?: string; subject: string; body: string; audience: Audience };

const STATUS: Record<Campaign["status"], [string, string]> = {
  DRAFT: ["Draft", "bg-sand text-ink-2"],
  SENDING: ["Sending", "bg-sky-50 text-sky-700"],
  SENT: ["Sent", "bg-emerald-50 text-ok"],
  CANCELED: ["Stopped", "bg-sand text-muted"],
};

export function CampaignManager({ initial, subscribers, monthly, storeName, aiCredits, mail }: { initial: Campaign[]; subscribers: number; monthly: number; storeName: string; aiCredits: number | null; mail: "live" | "log" | "off" }) {
  const [credits, setCredits] = useState(aiCredits ?? 0);
  const [brief, setBrief] = useState("");
  const toast = useToast();
  const [list, setList] = useState(initial);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [count, setCount] = useState<{ count: number; left: number } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const reload = useCallback(async () => setList((await api<{ campaigns: Campaign[] }>("/api/campaigns")).campaigns), []);

  // Live recipient count for the audience being edited.
  const audienceKey = draft ? JSON.stringify(draft.audience) : "";
  useEffect(() => {
    if (!draft) return;
    const t = setTimeout(() => api<{ count: number; left: number }>("/api/campaigns/audience", { body: { audience: draft.audience } }).then(setCount).catch(() => setCount(null)), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audienceKey]);

  // Poll campaigns that are sending; each poll also nudges the queue along.
  const sending = list.filter((c) => c.status === "SENDING").map((c) => c.id).join(",");
  useEffect(() => {
    if (!sending) return;
    const t = setInterval(async () => {
      for (const id of sending.split(",")) await api(`/api/campaigns/${id}`).catch(() => null);
      await reload();
    }, 4000);
    return () => clearInterval(t);
  }, [sending, reload]);

  async function save(): Promise<string | null> {
    if (!draft) return null;
    const body = { subject: draft.subject, body: draft.body, audience: draft.audience };
    const r = await api<{ campaign: Campaign }>(draft.id ? `/api/campaigns/${draft.id}` : "/api/campaigns", { method: draft.id ? "PUT" : "POST", body });
    setDraft((d) => (d ? { ...d, id: r.campaign.id } : d));
    await reload();
    return r.campaign.id;
  }

  async function run(label: string, fn: () => Promise<void>) {
    setBusy(label);
    try {
      await fn();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Something went wrong", "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      {mail !== "live" && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {mail === "off" ? "Email sending isn't set up on this server yet. You can write and save drafts; sending switches on once the platform connects an email provider." : "Development mode: no email provider is set, so campaign emails are printed to the server log instead of being sent."}
        </div>
      )}
      {!draft && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm text-muted"><Users className="size-4" /> {subscribers} subscriber{subscribers === 1 ? "" : "s"}, {monthly.toLocaleString("en-IN")} emails a month on your plan. <Link href="/dashboard/subscribers" className="font-semibold text-brand hover:underline">Manage</Link></p>
          <Button variant="brand" onClick={() => { setCount(null); setDraft({ subject: "", body: "", audience: presetAudience("all") }); }}><Plus className="size-4" /> New campaign</Button>
        </div>
      )}

      <AnimatePresence>
        {draft && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}>
            <Card className="grid gap-6 p-6 lg:grid-cols-[minmax(0,1fr)_300px]">
              <div className="space-y-4">
                {aiCredits !== null && (
                  <div className="rounded-2xl bg-night-soft p-3">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <Sparkles className="size-4 shrink-0 text-night" />
                      <input value={brief} onChange={(e) => setBrief(e.target.value)} maxLength={600} placeholder="What's it about? e.g. new festive kurtas, 12 pieces, free gift wrap on first 20 orders" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-night/50" />
                      <Button size="sm" variant="primary" loading={busy === "ai"} disabled={brief.trim().length < 5 || credits < 1} onClick={() => run("ai", async () => {
                        const preset = PRESETS.find((p) => p.key === draft.audience.preset);
                        const r = await api<{ subject: string; body: string; remaining: number }>("/api/ai/write", { body: { task: "campaign", storeName, brief, audience: preset ? `${preset.label} (${preset.hint})` : undefined } });
                        setDraft((d) => (d ? { ...d, subject: r.subject, body: r.body } : d));
                        setCredits(r.remaining);
                        toast(`Draft written. Read it through before sending. ${r.remaining} AI credits left.`);
                      })}>Draft with AI · 1 of {credits} credits</Button>
                    </div>
                  </div>
                )}
                <Field label="Subject"><Input value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} maxLength={120} placeholder="New drop: hand-block cotton kurtas" /></Field>
                <Field label="Message" hint="Plain text. Leave a blank line between paragraphs. Links starting with https:// become clickable.">
                  <Textarea rows={12} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} maxLength={10_000} placeholder={`Hi!\n\nOur festive collection is live. Twelve new pieces, each hand-finished in small batches.\n\nThe first 20 orders get free gift wrap.`} />
                </Field>
                <div className="rounded-2xl border border-line bg-paper p-4 text-sm">
                  <div className="text-xs text-muted">From {storeName}</div>
                  <div className="font-semibold">{draft.subject || "Your subject line"}</div>
                  <div className="mt-2 line-clamp-4 whitespace-pre-line text-ink-2">{draft.body || "Your message preview"}</div>
                  <div className="mt-3 text-xs text-muted">Every email ends with a shop button and an unsubscribe link.</div>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <span className="label">Send to</span>
                  <div className="space-y-1.5">
                    {PRESETS.map((p) => (
                      <button key={p.key} type="button" onClick={() => setDraft({ ...draft, audience: presetAudience(p.key) })} aria-pressed={draft.audience.preset === p.key} className={cn("w-full rounded-xl border px-3 py-2 text-left text-sm transition", draft.audience.preset === p.key ? "border-brand bg-brand-soft/60" : "border-line hover:border-ink/30")}>
                        <span className="block font-medium">{p.label}</span>
                        <span className="block text-xs text-muted">{p.hint}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <Field label="Only in this city (optional)"><Input value={draft.audience.city ?? ""} onChange={(e) => setDraft({ ...draft, audience: { ...draft.audience, city: e.target.value || null } })} maxLength={60} placeholder="Any city" /></Field>
                <div className="rounded-2xl bg-sand px-4 py-3 text-sm">
                  {count ? <><b className="text-lg tabular-nums">{count.count}</b> {count.count === 1 ? "person" : "people"} will get this. <span className="text-muted">{count.left.toLocaleString("en-IN")} emails left this month.</span></> : <span className="text-muted">Counting…</span>}
                </div>
                <div className="flex flex-col gap-2">
                  <Button variant="secondary" loading={busy === "test"} disabled={!draft.subject || draft.body.length < 20} onClick={() => run("test", async () => { const id = await save(); const r = await api<{ to: string }>(`/api/campaigns/${id}/test`, { method: "POST" }); toast(`Test sent to ${r.to}`); })}><MailCheck className="size-4" /> Send me a test</Button>
                  <Button variant="brand" loading={busy === "send"} disabled={mail === "off" || !draft.subject || draft.body.length < 20 || !count?.count} onClick={() => run("send", async () => {
                    if (!confirm(`Send “${draft.subject}” to ${count?.count} people now? This can't be undone.`)) return;
                    const id = await save();
                    const r = await api<{ recipients: number }>(`/api/campaigns/${id}/send`, { method: "POST" });
                    toast(`Sending to ${r.recipients} people`);
                    setDraft(null);
                    await reload();
                  })}><Send className="size-4" /> Send now</Button>
                  <Button variant="ghost" loading={busy === "save"} onClick={() => run("save", async () => { await save(); toast("Draft saved"); setDraft(null); })} disabled={!draft.subject || draft.body.length < 20}>Save draft and close</Button>
                  <Button variant="ghost" onClick={() => setDraft(null)}>Cancel</Button>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <Card className="overflow-hidden">
        {list.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Mail className="mx-auto size-8 text-brand" />
            <h2 className="mt-3 font-semibold">No campaigns yet</h2>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted">Tell subscribers about a new drop or a sale. Add a newsletter section to your store to grow the list.</p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {list.map((c) => {
              const [label, cls] = STATUS[c.status];
              const pct = c.recipientCount ? Math.round(((c.sentCount + c.failedCount) / c.recipientCount) * 100) : 0;
              return (
                <li key={c.id} className="flex flex-wrap items-center gap-3 px-6 py-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2"><span className="truncate font-medium">{c.subject}</span><span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", cls)}>{label}</span></div>
                    <div className="mt-0.5 text-xs text-muted">
                      {c.status === "DRAFT" ? `Created ${formatDate(c.createdAt)}` : `${c.sentCount} of ${c.recipientCount} sent${c.failedCount ? `, ${c.failedCount} failed` : ""}${c.sentAt ? `, ${formatDate(c.sentAt, true)}` : ""}`}
                    </div>
                    {c.status === "SENDING" && <div className="mt-2 h-1.5 max-w-xs overflow-hidden rounded-full bg-sand"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${pct}%` }} /></div>}
                  </div>
                  <div className="flex gap-1">
                    {c.status === "DRAFT" && <Button size="sm" variant="secondary" onClick={() => { setCount(null); setDraft({ id: c.id, subject: c.subject, body: c.body, audience: c.audience as Audience }); }}><Pencil className="size-4" /> Edit</Button>}
                    {(c.status === "DRAFT" || c.status === "SENDING") && (
                      <button onClick={() => run("del", async () => { if (!confirm(c.status === "DRAFT" ? "Delete this draft?" : "Stop sending? People who already got it keep it.")) return; await api(`/api/campaigns/${c.id}`, { method: "DELETE" }); await reload(); })} className="rounded-full p-2 text-muted hover:bg-red-50 hover:text-bad" aria-label={c.status === "DRAFT" ? "Delete draft" : "Stop sending"}><Trash2 className="size-4" /></button>
                    )}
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
