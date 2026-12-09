import { redirect } from "next/navigation";
import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { StaffManager } from "./staff-manager";

export const metadata = { title: "Staff" };

export default async function StaffPage() {
  const { store, access } = await requireStore();
  if (!access.owner) redirect("/dashboard?denied=1");
  const log = await db.auditLog.findMany({ where: { storeId: store.id }, orderBy: { createdAt: "desc" }, take: 30 });
  return (
    <div>
      <PageHeader title="Staff" description="Give your team their own logins, with access to only the parts of the store they need." />
      <StaffManager activity={log.map((l) => ({ id: l.id, action: l.action, target: l.target, actor: l.actorEmail, at: l.createdAt.toISOString() }))} />
    </div>
  );
}
