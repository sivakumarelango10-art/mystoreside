import { z } from "zod";
import { db } from "@/lib/db";
import { ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { PLANS } from "@/lib/plans";

/**
 * Plan changes. Subscription charging is intentionally a seam: plug a payment
 * provider's subscription API in here before charging real merchants. Today the
 * change is applied immediately and an invoice record is written.
 */
export const POST = route(async (req) => {
  const { store } = await apiStore();
  const { plan, cycle } = await parseBody(req, z.object({ plan: z.enum(["FREE", "GROWTH", "PRO"]), cycle: z.enum(["MONTHLY", "YEARLY"]) }));
  const p = PLANS[plan];
  const amount = cycle === "YEARLY" ? p.yearly : p.monthly;
  const renews = plan === "FREE" ? null : new Date(Date.now() + (cycle === "YEARLY" ? 365 : 30) * 86400_000);
  await db.$transaction([
    db.store.update({ where: { id: store.id }, data: { plan, billingCycle: cycle, planRenewsAt: renews } }),
    ...(amount > 0 ? [db.billingInvoice.create({ data: { storeId: store.id, plan, cycle, amount } })] : []),
    db.notification.create({
      data: { storeId: store.id, kind: "system", title: `You're on ${p.name} now`, body: plan === "FREE" ? "Your data is kept. Limits of the Starter plan apply." : "New limits are live.", link: "/dashboard/settings/billing" },
    }),
  ]);
  return ok({ ok: true });
});
