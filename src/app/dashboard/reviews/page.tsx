import Link from "next/link";
import { Star } from "lucide-react";
import type { ReviewStatus } from "@prisma/client";
import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { cn } from "@/lib/utils";
import { ReviewRow } from "./review-row";

export const metadata = { title: "Reviews" };

const TABS: [ReviewStatus, string][] = [["PENDING", "Waiting"], ["APPROVED", "Published"], ["HIDDEN", "Hidden"]];

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { store } = await requireStore();
  const want = (await searchParams).status;
  const status: ReviewStatus = TABS.some(([k]) => k === want) ? (want as ReviewStatus) : "PENDING";
  const [reviews, counts, avg] = await Promise.all([
    db.review.findMany({
      where: { storeId: store.id, status },
      orderBy: { createdAt: "desc" },
      take: 200,
      include: { product: { select: { name: true, slug: true } }, order: { select: { number: true } } },
    }),
    db.review.groupBy({ by: ["status"], where: { storeId: store.id }, _count: true }),
    db.review.aggregate({ where: { storeId: store.id, status: "APPROVED" }, _avg: { rating: true } }),
  ]);
  const count = (s: ReviewStatus) => counts.find((c) => c.status === s)?._count ?? 0;
  return (
    <div>
      <PageHeader
        title="Reviews"
        description={count("APPROVED") ? `${count("APPROVED")} published, averaging ${(avg._avg.rating ?? 0).toFixed(1)} stars` : "Buyers can review products once their order is delivered."}
      />
      <div className="mb-4 flex gap-1 rounded-full bg-sand p-1 text-sm w-fit">
        {TABS.map(([k, l]) => (
          <Link key={k} href={`/dashboard/reviews?status=${k}`} className={cn("rounded-full px-3.5 py-1.5 font-medium", status === k ? "bg-white shadow-sm" : "text-ink-2")}>
            {l} <span className="text-muted">{count(k)}</span>
          </Link>
        ))}
      </div>
      <Card className="overflow-hidden">
        {reviews.length === 0 ? (
          <EmptyState
            icon={<Star className="size-6" />}
            title={status === "PENDING" ? "Nothing waiting for you" : status === "APPROVED" ? "No published reviews yet" : "No hidden reviews"}
            description="When a delivered order's buyer reviews a product, it lands here for you to approve before it shows on your store."
          />
        ) : (
          <ul className="divide-y divide-line">
            {reviews.map((r) => (
              <ReviewRow
                key={r.id}
                review={{ id: r.id, name: r.name, rating: r.rating, body: r.body, reply: r.reply, status: r.status, createdAt: r.createdAt.toISOString(), product: r.product.name, orderNumber: r.order.number }}
              />
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
