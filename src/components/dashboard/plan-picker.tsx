"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { api } from "@/lib/client";
import { PLANS, planOrder } from "@/lib/plans";
import { formatINR } from "@/lib/money";
import { Button } from "@/components/ui";
import { useToast } from "@/components/toast";
import { cn } from "@/lib/utils";

export function PlanPicker({ current, cycle: initialCycle }: { current: "FREE" | "GROWTH" | "PRO"; cycle: "MONTHLY" | "YEARLY" }) {
  const [cycle, setCycle] = useState(initialCycle);
  const [busy, setBusy] = useState<string | null>(null);
  const router = useRouter();
  const toast = useToast();

  async function choose(plan: string) {
    const p = PLANS[plan as keyof typeof PLANS];
    const price = cycle === "YEARLY" ? p.yearly : p.monthly;
    if (!confirm(plan === "FREE" ? "Switch to Starter? Your data stays, limits apply." : `Switch to ${p.name} for ${formatINR(price)} / ${cycle === "YEARLY" ? "year" : "month"}?`)) return;
    setBusy(plan);
    try {
      await api("/api/settings/billing", { body: { plan, cycle } });
      toast(`You're on ${p.name}`);
      router.refresh();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <div className="mb-4 flex justify-center">
        <div className="flex gap-1 rounded-full bg-sand p-1 text-sm">
          {(["MONTHLY", "YEARLY"] as const).map((c) => (
            <button key={c} onClick={() => setCycle(c)} className={cn("rounded-full px-4 py-1.5 font-medium", cycle === c ? "bg-white shadow-sm" : "text-ink-2")}>
              {c === "MONTHLY" ? "Monthly" : "Yearly · save up to 25%"}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {planOrder.map((id) => {
          const p = PLANS[id];
          const price = cycle === "YEARLY" ? p.yearly : p.monthly;
          const isCurrent = id === current;
          return (
            <div key={id} className={cn("card flex flex-col p-5", id === "GROWTH" && "border-brand ring-1 ring-brand")}>
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold">{p.name}</h3>
                {id === "GROWTH" && <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand-dark">Popular</span>}
              </div>
              <p className="mt-1 text-sm text-muted">{p.blurb}</p>
              <div className="mt-4 font-display text-3xl font-bold">
                {price === 0 ? "₹0" : formatINR(price)}
                <span className="text-sm font-normal text-muted"> / {cycle === "YEARLY" ? "year" : "month"}</span>
              </div>
              <ul className="mt-4 flex-1 space-y-2 text-sm">
                {p.highlights.map((h) => <li key={h} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-ok" />{h}</li>)}
              </ul>
              <Button className="mt-5" variant={isCurrent ? "secondary" : id === "GROWTH" ? "brand" : "primary"} disabled={isCurrent} loading={busy === id} onClick={() => choose(id)}>
                {isCurrent ? "Current plan" : planOrder.indexOf(id) > planOrder.indexOf(current) ? `Upgrade to ${p.name}` : `Switch to ${p.name}`}
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
