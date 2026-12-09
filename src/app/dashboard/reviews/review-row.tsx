"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, EyeOff, MessageSquareReply, Star } from "lucide-react";
import { api } from "@/lib/client";
import { Button, Textarea } from "@/components/ui";
import { useToast } from "@/components/toast";
import { cn, timeAgo } from "@/lib/utils";

type Row = { id: string; name: string; rating: number; body: string; reply: string | null; status: "PENDING" | "APPROVED" | "HIDDEN"; createdAt: string; product: string; orderNumber: number };

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex", className)} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} className={cn("size-4", i <= value ? "fill-haldi text-haldi" : "text-line")} aria-hidden />)}
    </span>
  );
}

export function ReviewRow({ review: r }: { review: Row }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [replying, setReplying] = useState(false);
  const [reply, setReply] = useState(r.reply ?? "");
  async function patch(body: Record<string, unknown>, done: string) {
    setBusy(true);
    try {
      await api(`/api/reviews/${r.id}`, { method: "PATCH", body });
      toast(done);
      setReplying(false);
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't update the review", "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <li className="px-5 py-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Stars value={r.rating} />
        <span className="font-semibold">{r.name}</span>
        <span className="text-sm text-muted">on {r.product}, order #{r.orderNumber}, {timeAgo(new Date(r.createdAt))}</span>
      </div>
      <p className="mt-2 max-w-3xl whitespace-pre-line text-sm leading-relaxed">{r.body}</p>
      {r.reply && !replying && <p className="mt-2 max-w-3xl rounded-xl bg-sand px-3 py-2 text-sm"><span className="font-semibold">Your reply: </span>{r.reply}</p>}
      {replying && (
        <div className="mt-3 max-w-3xl space-y-2">
          <Textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={3} maxLength={600} placeholder="Thank them, or answer their question. Shown under the review." />
          <div className="flex gap-2">
            <Button size="sm" variant="brand" loading={busy} onClick={() => patch({ reply }, "Reply saved")}>Save reply</Button>
            <Button size="sm" variant="ghost" onClick={() => setReplying(false)}>Cancel</Button>
          </div>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {r.status !== "APPROVED" && <Button size="sm" variant="brand" disabled={busy} onClick={() => patch({ status: "APPROVED" }, "Published on your store")}><Check className="size-4" /> Publish</Button>}
        {r.status !== "HIDDEN" && <Button size="sm" variant="secondary" disabled={busy} onClick={() => patch({ status: "HIDDEN" }, "Review hidden")}><EyeOff className="size-4" /> Hide</Button>}
        {!replying && <Button size="sm" variant="ghost" disabled={busy} onClick={() => setReplying(true)}><MessageSquareReply className="size-4" /> {r.reply ? "Edit reply" : "Reply"}</Button>}
      </div>
    </li>
  );
}
