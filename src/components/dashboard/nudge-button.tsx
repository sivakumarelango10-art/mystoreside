"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Lock, MessageCircle } from "lucide-react";
import { api } from "@/lib/client";
import { useToast } from "@/components/toast";

export function NudgeButton({ id, allowed }: { id: string; allowed: boolean }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const router = useRouter();
  if (!allowed) {
    return (
      <Link href="/dashboard/settings/billing" className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-muted">
        <Lock className="size-3.5" /> Nudge on Growth
      </Link>
    );
  }
  return (
    <button
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const win = window.open("", "_blank");
        try {
          const { url } = await api<{ url: string }>(`/api/carts/${id}/nudge`, { body: {} });
          if (win) win.location.href = url;
          else window.location.href = url;
          router.refresh();
        } catch (e) {
          win?.close();
          toast((e as Error).message, "error");
        } finally {
          setBusy(false);
        }
      }}
      className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
    >
      <MessageCircle className="size-3.5" /> Send nudge
    </button>
  );
}
