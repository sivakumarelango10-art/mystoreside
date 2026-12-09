import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { requireStore } from "@/lib/auth";
import { PLANS } from "@/lib/plans";
import { Card, PageHeader } from "@/components/ui";
import { AccountSettings } from "@/components/dashboard/account-settings";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { user, store } = await requireStore();
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Settings" />
      <Link href="/dashboard/settings/billing" className="card flex items-center gap-4 p-5 hover:border-ink/30">
        <div className="flex-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted">Plan</div>
          <div className="mt-0.5 font-semibold">{PLANS[store.plan].name}{store.planRenewsAt && <span className="font-normal text-muted"> · renews {store.planRenewsAt.toLocaleDateString("en-IN")}</span>}</div>
        </div>
        <span className="text-sm font-semibold text-brand">Plans & billing</span>
        <ArrowRight className="size-4 text-brand" />
      </Link>
      <Card className="p-5 text-sm">
        <div className="text-xs font-semibold uppercase tracking-wider text-muted">Store link</div>
        <p className="mt-1">Your store slug is <code className="rounded bg-sand px-1.5">{store.slug}</code>. To keep shared links working, contact support to change it.</p>
      </Card>
      <AccountSettings user={{ name: user.name, email: user.email, phone: user.phone ?? "" }} />
    </div>
  );
}
