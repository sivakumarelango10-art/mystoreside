"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Banknote, CreditCard, QrCode } from "lucide-react";
import { api } from "@/lib/client";
import { Button, Card, Field, Input } from "@/components/ui";
import { useToast } from "@/components/toast";
import { CopyButton } from "@/components/copy-button";

type Init = {
  upiEnabled: boolean; upiId: string; upiName: string; codEnabled: boolean; razorpayEnabled: boolean;
  razorpayKeyId: string; hasSecret: boolean; hasWebhookSecret: boolean;
};

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-ok" : "bg-line"}`}>
      <span className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : ""}`} />
    </button>
  );
}

export function PaymentSettings({ initial, webhookUrl }: { initial: Init; webhookUrl: string }) {
  const [s, setS] = useState({ ...initial, razorpayKeySecret: "", razorpayWebhookSecret: "" });
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const router = useRouter();

  async function save() {
    setBusy(true);
    try {
      await api("/api/settings/payments", {
        method: "PUT",
        body: {
          upiEnabled: s.upiEnabled,
          upiId: s.upiId || null,
          upiName: s.upiName || null,
          codEnabled: s.codEnabled,
          razorpayEnabled: s.razorpayEnabled,
          razorpayKeyId: s.razorpayKeyId || null,
          razorpayKeySecret: s.razorpayKeySecret || undefined,
          razorpayWebhookSecret: s.razorpayWebhookSecret || undefined,
        },
      });
      toast("Payment settings saved");
      setS((x) => ({ ...x, razorpayKeySecret: "", razorpayWebhookSecret: "", hasSecret: x.hasSecret || Boolean(x.razorpayKeySecret) }));
      router.refresh();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <div className="flex items-start gap-4">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-night-soft text-night"><QrCode className="size-5" /></div>
          <div className="flex-1">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold">UPI (GPay, PhonePe, Paytm)</h3>
                <p className="text-sm text-muted">Buyers scan a QR or tap to pay from their phone. No fees. You confirm the payment in your dashboard.</p>
              </div>
              <Toggle checked={s.upiEnabled} onChange={(v) => setS((x) => ({ ...x, upiEnabled: v }))} label="UPI" />
            </div>
            {s.upiEnabled && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Field label="UPI ID"><Input value={s.upiId} onChange={(e) => setS((x) => ({ ...x, upiId: e.target.value }))} placeholder="yourname@okhdfcbank" /></Field>
                <Field label="Name shown to buyers"><Input value={s.upiName} onChange={(e) => setS((x) => ({ ...x, upiName: e.target.value }))} /></Field>
              </div>
            )}
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-start gap-4">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-warn"><Banknote className="size-5" /></div>
          <div className="flex flex-1 items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold">Cash on delivery</h3>
              <p className="text-sm text-muted">Buyer pays the courier. Mark it paid once the money reaches you.</p>
            </div>
            <Toggle checked={s.codEnabled} onChange={(v) => setS((x) => ({ ...x, codEnabled: v }))} label="Cash on delivery" />
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-start gap-4">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-700"><CreditCard className="size-5" /></div>
          <div className="flex-1">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold">Razorpay (cards, netbanking, wallets)</h3>
                <p className="text-sm text-muted">Payments are confirmed automatically. Razorpay charges its own fee; Storehub adds nothing.</p>
              </div>
              <Toggle checked={s.razorpayEnabled} onChange={(v) => setS((x) => ({ ...x, razorpayEnabled: v }))} label="Razorpay" />
            </div>
            {s.razorpayEnabled && (
              <div className="mt-4 space-y-3">
                <Field label="Key ID" hint="Razorpay Dashboard → Account & Settings → API keys">
                  <Input value={s.razorpayKeyId} onChange={(e) => setS((x) => ({ ...x, razorpayKeyId: e.target.value.trim() }))} placeholder="rzp_live_…" />
                </Field>
                <Field label="Key secret" hint={s.hasSecret ? "Saved and encrypted. Leave blank to keep it." : "Stored encrypted. Never shown again."}>
                  <Input type="password" autoComplete="off" value={s.razorpayKeySecret} onChange={(e) => setS((x) => ({ ...x, razorpayKeySecret: e.target.value }))} placeholder={s.hasSecret ? "••••••••••••" : ""} />
                </Field>
                <div className="rounded-xl bg-paper p-3 text-sm">
                  <div className="font-medium">Webhook (recommended)</div>
                  <p className="text-xs text-muted">Add this URL in Razorpay → Webhooks with events <code>payment.captured</code> and <code>payment.failed</code>, then paste the webhook secret below.</p>
                  <div className="mt-2 flex items-center gap-2"><code className="min-w-0 flex-1 truncate rounded bg-white px-2 py-1 text-xs">{webhookUrl}</code><CopyButton text={webhookUrl} /></div>
                  <Input className="mt-2" type="password" autoComplete="off" value={s.razorpayWebhookSecret} onChange={(e) => setS((x) => ({ ...x, razorpayWebhookSecret: e.target.value }))} placeholder={initial.hasWebhookSecret ? "Webhook secret saved — leave blank to keep" : "Webhook secret"} />
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>
      <Button variant="brand" size="lg" loading={busy} onClick={save}>Save payment settings</Button>
    </div>
  );
}
