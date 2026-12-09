import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getStoreBySlug } from "@/lib/storefront";
import { checkUnsubToken } from "@/lib/campaigns";
import { UnsubscribeButton } from "./unsubscribe-button";

export const metadata = { title: "Unsubscribe", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Asks for a click rather than unsubscribing on load, because mail scanners open links on their own. */
export default async function UnsubscribePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ s?: string; t?: string }> }) {
  const [{ slug }, { s = "", t = "" }] = await Promise.all([params, searchParams]);
  const store = await getStoreBySlug(slug);
  if (!store) notFound();
  const valid = Boolean(s) && checkUnsubToken(s, t);
  const sub = valid ? await db.subscriber.findFirst({ where: { id: s, storeId: store.id }, select: { email: true, unsubscribedAt: true } }) : null;
  return (
    <div className="mx-auto max-w-md px-5 py-20 text-center">
      <h1 className="font-store text-3xl font-bold">Email updates from {store.name}</h1>
      {!sub ? (
        <p className="sf-muted mt-3">This link isn&apos;t valid any more. If you keep getting emails, reply to one and ask to be removed.</p>
      ) : sub.unsubscribedAt ? (
        <p className="sf-muted mt-3">{sub.email} is unsubscribed. You won&apos;t get marketing emails from this store.</p>
      ) : (
        <>
          <p className="sf-muted mt-3">Stop sending launch and offer emails to {sub.email}? Order updates still come through.</p>
          <UnsubscribeButton slug={store.slug} s={s} t={t} />
        </>
      )}
    </div>
  );
}
