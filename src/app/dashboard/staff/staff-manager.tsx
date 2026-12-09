"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Mail, Trash2, UserPlus } from "lucide-react";
import { api } from "@/lib/client";
import { useToast } from "@/components/toast";
import { Button, Card, Field, Input } from "@/components/ui";
import { GRANTABLE, PERMISSIONS, ROLE_PRESETS, type Permission } from "@/lib/permissions";
import { cn, timeAgo } from "@/lib/utils";

type Member = { id: string; email: string; name: string | null; permissions: string[]; status: "INVITED" | "ACTIVE"; invitedAt: string; acceptedAt: string | null };
type Activity = { id: string; action: string; target: string | null; actor: string | null; at: string };

const ACTIONS: Record<string, string> = {
  "staff.invite": "invited", "staff.reinvite": "re-sent an invite to", "staff.update": "changed access for", "staff.remove": "removed",
  "staff.accept": "joined the team", "settings.payments": "changed payment settings", "order.update": "updated order", "order.cancel": "cancelled order",
};

function PermissionPicker({ value, onChange }: { value: Permission[]; onChange: (v: Permission[]) => void }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {ROLE_PRESETS.map((r) => {
          const on = r.permissions.length === value.length && r.permissions.every((p) => value.includes(p));
          return (
            <button key={r.key} type="button" title={r.description} onClick={() => onChange(r.permissions)} className={cn("rounded-full border px-3 py-1.5 text-sm font-medium transition", on ? "border-brand bg-brand-soft text-brand-dark" : "border-line hover:border-ink/30")}>
              {r.label}
            </button>
          );
        })}
      </div>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {GRANTABLE.map((p) => (
          <label key={p} className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line px-3 py-2 text-sm hover:bg-sand/60">
            <input type="checkbox" className="size-4 accent-[var(--color-brand)]" checked={value.includes(p)} onChange={(e) => onChange(e.target.checked ? [...value, p] : value.filter((x) => x !== p))} />
            {PERMISSIONS[p]}
          </label>
        ))}
      </div>
      <p className="text-xs text-muted">Payments, billing and staff stay with you, the owner.</p>
    </div>
  );
}

export function StaffManager({ activity }: { activity: Activity[] }) {
  const toast = useToast();
  const [members, setMembers] = useState<Member[] | null>(null);
  const [limit, setLimit] = useState(0);
  const [email, setEmail] = useState("");
  const [perms, setPerms] = useState<Permission[]>(ROLE_PRESETS[1].permissions);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Permission[]>([]);

  const load = useCallback(() => api<{ members: Member[]; limit: number }>("/api/staff").then((r) => { setMembers(r.members); setLimit(r.limit); }), []);
  useEffect(() => { load().catch(() => setMembers([])); }, [load]);

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/staff", { body: { email, permissions: perms } });
      toast(`Invite sent to ${email}`);
      setEmail("");
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't send the invite", "error");
    } finally {
      setBusy(false);
    }
  }
  async function save(m: Member) {
    try {
      await api(`/api/staff/${m.id}`, { method: "PATCH", body: { permissions: draft } });
      toast("Access updated");
      setEditing(null);
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't update", "error");
    }
  }
  async function remove(m: Member) {
    if (!confirm(`Remove ${m.email}? They'll lose access straight away.`)) return;
    await api(`/api/staff/${m.id}`, { method: "DELETE" }).catch(() => null);
    toast("Removed");
    await load();
  }
  async function resend(m: Member) {
    try {
      await api("/api/staff", { body: { email: m.email, permissions: m.permissions } });
      toast("Invite re-sent");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't re-send", "error");
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-6">
        <Card className="p-6">
          <h2 className="flex items-center gap-2 font-semibold"><UserPlus className="size-5 text-brand" /> Invite someone</h2>
          <form onSubmit={invite} className="mt-4 space-y-4">
            <Field label="Their email"><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" /></Field>
            <div><span className="label">What they can work on</span><PermissionPicker value={perms} onChange={setPerms} /></div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-muted">{members ? `${members.length} of ${limit} staff accounts used` : ""}</span>
              <Button type="submit" variant="brand" loading={busy} disabled={!perms.length}><Mail className="size-4" /> Send invite</Button>
            </div>
          </form>
        </Card>
        <Card className="overflow-hidden">
          <div className="border-b border-line px-6 py-4 font-semibold">Your team</div>
          {members === null ? (
            <div className="p-6"><div className="skeleton h-16" /></div>
          ) : members.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-muted">Just you so far. Invite someone above and they'll get an email with a link to join.</p>
          ) : (
            <ul className="divide-y divide-line">
              <AnimatePresence initial={false}>
                {members.map((m) => (
                  <motion.li key={m.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="px-6 py-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="grid size-9 place-items-center rounded-full bg-night text-sm font-semibold text-mist">{(m.name ?? m.email).slice(0, 1).toUpperCase()}</span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{m.name ?? m.email}</div>
                        <div className="truncate text-xs text-muted">{m.name ? `${m.email}, ` : ""}{m.status === "ACTIVE" ? `joined ${timeAgo(new Date(m.acceptedAt!))}` : `invited ${timeAgo(new Date(m.invitedAt))}`}</div>
                      </div>
                      {m.status === "INVITED" && <span className="rounded-full bg-haldi-soft px-2 py-0.5 text-xs font-semibold text-ink">Invite pending</span>}
                      <div className="flex gap-1">
                        {m.status === "INVITED" && <Button size="sm" variant="ghost" onClick={() => resend(m)}>Re-send</Button>}
                        <Button size="sm" variant="secondary" onClick={() => { setEditing(editing === m.id ? null : m.id); setDraft(m.permissions as Permission[]); }}>Change access</Button>
                        <button onClick={() => remove(m)} className="rounded-full p-2 text-muted hover:bg-red-50 hover:text-bad" aria-label={`Remove ${m.email}`}><Trash2 className="size-4" /></button>
                      </div>
                    </div>
                    {editing === m.id ? (
                      <div className="mt-4 rounded-2xl bg-paper p-4">
                        <PermissionPicker value={draft} onChange={setDraft} />
                        <div className="mt-3 flex gap-2"><Button size="sm" variant="brand" onClick={() => save(m)}><Check className="size-4" /> Save access</Button><Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button></div>
                      </div>
                    ) : (
                      <div className="mt-2 flex flex-wrap gap-1.5 pl-12">
                        {m.permissions.map((p) => <span key={p} className="rounded-full bg-sand px-2 py-0.5 text-xs">{PERMISSIONS[p as Permission] ?? p}</span>)}
                      </div>
                    )}
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </Card>
      </div>
      <Card className="h-fit p-6">
        <h2 className="font-semibold">Recent activity</h2>
        {activity.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Staff changes, payment settings and refunds will be recorded here.</p>
        ) : (
          <ol className="mt-4 space-y-3 text-sm">
            {activity.map((a) => (
              <li key={a.id} className="border-l-2 border-line pl-3">
                <span className="font-medium">{a.actor ?? "Someone"}</span> {ACTIONS[a.action] ?? a.action}{a.target && a.action !== "staff.accept" ? <> <span className="font-medium">{a.target}</span></> : null}
                <div className="text-xs text-muted">{timeAgo(new Date(a.at))}</div>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </div>
  );
}
