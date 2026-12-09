"use client";

import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { useToast } from "@/components/toast";

export function AdminStoreControls({ id, plan, status }: { id: string; plan: string; status: string }) {
  const router = useRouter();
  const toast = useToast();
  async function patch(body: Record<string, string>) {
    try {
      await api(`/api/admin/stores/${id}`, { method: "PATCH", body });
      toast("Store updated");
      router.refresh();
    } catch (e) {
      toast((e as Error).message, "error");
    }
  }
  return (
    <div className="flex items-center gap-2">
      <select value={plan} onChange={(e) => patch({ plan: e.target.value })} className="input h-8 w-28 py-0 text-xs">
        <option value="FREE">Starter</option>
        <option value="GROWTH">Growth</option>
        <option value="PRO">Pro</option>
      </select>
      <button
        onClick={() => confirm(status === "ACTIVE" ? "Suspend this store? Buyers won't be able to order." : "Reactivate this store?") && patch({ status: status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" })}
        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status === "ACTIVE" ? "bg-emerald-50 text-ok" : "bg-red-50 text-bad"}`}
      >
        {status === "ACTIVE" ? "Active" : "Suspended"}
      </button>
    </div>
  );
}
