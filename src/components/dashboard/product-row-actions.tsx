"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, ExternalLink, Trash2 } from "lucide-react";
import { api } from "@/lib/client";
import { useToast } from "@/components/toast";

export function ProductRowActions({ id, status, slug, storeSlug }: { id: string; status: string; slug: string; storeSlug: string }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    try {
      await api(`/api/products/${id}`, { method: "PATCH", body: { status: status === "ACTIVE" ? "DRAFT" : "ACTIVE" } });
      toast(status === "ACTIVE" ? "Hidden from your store" : "Live on your store");
      router.refresh();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm("Delete this product? Past orders keep their details.")) return;
    setBusy(true);
    try {
      await api(`/api/products/${id}`, { method: "DELETE" });
      toast("Product deleted");
      router.refresh();
    } catch (e) {
      toast((e as Error).message, "error");
      setBusy(false);
    }
  }

  return (
    <div className="inline-flex items-center gap-1">
      <a href={`/s/${storeSlug}/p/${slug}`} target="_blank" rel="noreferrer" className="rounded-lg p-2 text-muted hover:bg-sand hover:text-ink" title="View in store">
        <ExternalLink className="size-4" />
      </a>
      <button disabled={busy} onClick={toggle} className="rounded-lg p-2 text-muted hover:bg-sand hover:text-ink" title={status === "ACTIVE" ? "Hide" : "Make live"}>
        {status === "ACTIVE" ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
      <button disabled={busy} onClick={remove} className="rounded-lg p-2 text-muted hover:bg-red-50 hover:text-bad" title="Delete">
        <Trash2 className="size-4" />
      </button>
    </div>
  );
}
