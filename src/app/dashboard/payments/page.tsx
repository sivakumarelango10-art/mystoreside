import { requireStore } from "@/lib/auth";
import { env } from "@/lib/env";
import { PageHeader } from "@/components/ui";
import { PaymentSettings } from "@/components/dashboard/payment-settings";

export const metadata = { title: "Payments" };

export default async function PaymentsPage() {
  const { store } = await requireStore();
  return (
    <div className="max-w-3xl">
      <PageHeader title="Payments" description="StoreHub takes 0% of your sales. Money goes straight to you." />
      <PaymentSettings
        initial={{
          upiEnabled: store.upiEnabled,
          upiId: store.upiId ?? "",
          upiName: store.upiName ?? store.name,
          codEnabled: store.codEnabled,
          razorpayEnabled: store.razorpayEnabled,
          razorpayKeyId: store.razorpayKeyId ?? "",
          hasSecret: Boolean(store.razorpayKeySecretEnc),
          hasWebhookSecret: Boolean(store.razorpayWebhookSecEnc),
        }}
        webhookUrl={`${env.appUrl}/api/webhooks/razorpay/${store.id}`}
      />
    </div>
  );
}
