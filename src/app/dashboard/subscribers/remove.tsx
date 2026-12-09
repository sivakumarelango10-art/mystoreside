"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { X } from "lucide-react";
import { api } from "@/lib/client";

export function RemoveSubscriber({ id, email }: { id: string; email: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      disabled={busy}
      onClick={async () => {
        if (!confirm(`Remove ${email} from your list?`)) return;
        setBusy(true);
        await api(`/api/subscribers/${id}`, { method: "DELETE" }).catch(() => null);
        router.refresh();
      }}
      className="rounded-full p-1.5 text-muted hover:bg-red-50 hover:text-bad disabled:opacity-40"
      aria-label={`Remove ${email}`}
    >
      <X className="size-4" />
    </button>
  );
}
