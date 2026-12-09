import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge, Card, CardHeader, PageHeader } from "@/components/ui";
import { SupportCenter } from "@/components/support-center";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Help & support" };

const FAQ = [
  ["How do buyers pay me?", "Turn on UPI with your UPI ID, cash on delivery, or connect your own Razorpay account in Payments. Money goes straight to you; Storehub takes no commission."],
  ["How do I confirm a UPI payment?", "When a buyer pays by UPI they enter the reference number (UTR). Match it in your bank or UPI app, then press Payment received on the order."],
  ["Can I use my store link in my Instagram bio?", "Yes. Copy it from the top of your dashboard. Links opened from Instagram, WhatsApp and Facebook are tracked as separate channels in Analytics."],
  ["What happens if I downgrade?", "Nothing is deleted. You just can't add more than the new plan allows until you're under its limits."],
  ["How do refunds work?", "You refund buyers directly (UPI, bank transfer or from your Razorpay dashboard), then mark the order Refunded to keep your records straight."],
];

export default async function SupportPage() {
  const { user } = await requireStore();
  const tickets = await db.supportTicket.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Help & support" description="We reply within a working day, usually much sooner." />
      <Card>
        <CardHeader title="Quick answers" />
        <div className="divide-y divide-line">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group px-5 py-3.5">
              <summary className="cursor-pointer list-none font-medium marker:hidden">{q}</summary>
              <p className="mt-2 text-sm text-muted">{a}</p>
            </details>
          ))}
        </div>
      </Card>
      <SupportCenter
        tickets={tickets.map((t) => ({
          id: t.id,
          subject: t.subject,
          status: t.status,
          updatedAt: formatDate(t.updatedAt, true),
          messages: t.messages.map((m) => ({ id: m.id, body: m.body, fromStaff: m.fromStaff, at: formatDate(m.createdAt, true) })),
        }))}
      />
      {tickets.length > 0 && <p className="text-xs text-muted">Status: <Badge>Open</Badge> waiting on us · <Badge tone="info">Answered</Badge> waiting on you</p>}
    </div>
  );
}
