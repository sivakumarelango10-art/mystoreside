"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { Badge, Button, Card, CardHeader, Field, Input, Textarea } from "@/components/ui";
import { useToast } from "@/components/toast";
import { cn } from "@/lib/utils";

type Ticket = { id: string; subject: string; status: string; updatedAt: string; messages: { id: string; body: string; fromStaff: boolean; at: string }[] };

export function SupportCenter({ tickets, staff = false }: { tickets: Ticket[]; staff?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState<string | null>(tickets[0]?.id ?? null);
  const [reply, setReply] = useState("");

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/support", { body: { subject, body } });
      setSubject("");
      setBody("");
      toast("Message sent. We'll reply here.");
      router.refresh();
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function send(id: string, close = false) {
    setBusy(true);
    try {
      await api(`/api/support/${id}`, { body: { body: reply, close } });
      setReply("");
      router.refresh();
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {!staff && (
        <Card>
          <CardHeader title="Message the Storehub team" />
          <form onSubmit={create} className="space-y-4 p-5">
            <Field label="Subject"><Input value={subject} onChange={(e) => setSubject(e.target.value)} required minLength={3} maxLength={120} /></Field>
            <Field label="How can we help?"><Textarea value={body} onChange={(e) => setBody(e.target.value)} required minLength={5} rows={4} maxLength={4000} /></Field>
            <Button type="submit" variant="brand" loading={busy}>Send</Button>
          </form>
        </Card>
      )}
      {tickets.length > 0 && (
        <Card>
          <CardHeader title={staff ? "Tickets" : "Your conversations"} />
          <ul className="divide-y divide-line">
            {tickets.map((t) => (
              <li key={t.id}>
                <button onClick={() => setOpenId(openId === t.id ? null : t.id)} className="flex w-full items-center gap-3 px-5 py-3.5 text-left hover:bg-paper">
                  <span className="flex-1 font-medium">{t.subject}</span>
                  <span className="text-xs text-muted">{t.updatedAt}</span>
                  <Badge tone={t.status === "ANSWERED" ? "info" : t.status === "CLOSED" ? "neutral" : "brand"}>{t.status.toLowerCase()}</Badge>
                </button>
                {openId === t.id && (
                  <div className="space-y-3 bg-paper px-5 py-4">
                    {t.messages.map((m) => (
                      <div key={m.id} className={cn("max-w-[85%] rounded-2xl px-4 py-2.5 text-sm", m.fromStaff === staff ? "ml-auto bg-ink text-white" : "bg-white border border-line")}>
                        <p className="whitespace-pre-wrap">{m.body}</p>
                        <p className={cn("mt-1 text-[11px]", m.fromStaff === staff ? "text-white/60" : "text-muted")}>{m.fromStaff ? "Storehub team" : "Merchant"} · {m.at}</p>
                      </div>
                    ))}
                    {t.status !== "CLOSED" && (
                      <div className="flex gap-2 pt-2">
                        <Input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Write a reply" />
                        <Button loading={busy} disabled={!reply.trim()} onClick={() => send(t.id)}>Reply</Button>
                        <Button variant="ghost" onClick={() => send(t.id, true)}>Close</Button>
                      </div>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
