import Link from "next/link";
import { Download, MailPlus } from "lucide-react";
import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { timeAgo } from "@/lib/utils";
import { RemoveSubscriber } from "./remove";

export const metadata = { title: "Subscribers" };

export default async function SubscribersPage() {
  const { store } = await requireStore();
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [subs, total, recent] = await Promise.all([
    db.subscriber.findMany({ where: { storeId: store.id, unsubscribedAt: null }, orderBy: { createdAt: "desc" }, take: 500 }),
    db.subscriber.count({ where: { storeId: store.id, unsubscribedAt: null } }),
    db.subscriber.count({ where: { storeId: store.id, unsubscribedAt: null, createdAt: { gte: since } } }),
  ]);
  return (
    <div>
      <PageHeader
        title="Subscribers"
        description={`${total} on your list, ${recent} joined in the last 30 days`}
        actions={total > 0 ? <a download href="/api/subscribers/export" className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-semibold"><Download className="size-4" /> Export CSV</a> : undefined}
      />
      <Card className="overflow-hidden">
        {subs.length === 0 ? (
          <EmptyState
            icon={<MailPlus className="size-6" />}
            title="No subscribers yet"
            description="Add a Newsletter sign-up section to your store and every email collected will show up here."
            action={<Link href="/builder" className="inline-flex h-10 items-center rounded-full bg-brand px-5 text-sm font-semibold text-white">Open the store builder</Link>}
          />
        ) : (
          <ul className="divide-y divide-line">
            {subs.map((s) => (
              <li key={s.id} className="flex items-center gap-4 px-5 py-3 text-sm">
                <span className="min-w-0 flex-1 truncate font-medium">{s.email}</span>
                <span className="hidden text-muted sm:block">{timeAgo(s.createdAt)}</span>
                <RemoveSubscriber id={s.id} email={s.email} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
