"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { Button, Card, CardHeader, Field, Input, Select } from "@/components/ui";
import { useToast } from "@/components/toast";
import { formatINR } from "@/lib/money";

const FLOW: Record<string, { next: string; label: string } | null> = {
  PENDING: { next: "CONFIRMED", label: "Confirm order" },
  CONFIRMED: { next: "PROCESSING", label: "Mark as packing" },
  PROCESSING: { next: "SHIPPED", label: "Mark as shipped" },
  SHIPPED: { next: "DELIVERED", label: "Mark as delivered" },
  DELIVERED: null,
  CANCELLED: null,
};

export function OrderActions(props: {
  id: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  paymentRef: string | null;
  total: number;
  tracking: { carrier: string | null; number: string | null; url: string | null };
}) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [carrier, setCarrier] = useState(props.tracking.carrier ?? "");
  const [number, setNumber] = useState(props.tracking.number ?? "");
  const [url, setUrl] = useState(props.tracking.url ?? "");
  const [note, setNote] = useState("");

  async function update(key: string, body: Record<string, unknown>, done: string) {
    setBusy(key);
    try {
      await api(`/api/orders/${props.id}`, { method: "PATCH", body });
      toast(done);
      router.refresh();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(null);
    }
  }

  const step = FLOW[props.status];
  const closed = props.status === "CANCELLED" || props.status === "DELIVERED";

  return (
    <Card>
      <CardHeader title="Manage order" />
      <div className="space-y-5 p-5">
        {props.paymentStatus === "AWAITING_CONFIRMATION" && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
            <p>
              The buyer says they paid <b>{formatINR(props.total)}</b> by UPI{props.paymentRef && <> with reference <b className="font-mono">{props.paymentRef}</b></>}. Check your bank or UPI app before confirming.
            </p>
            <div className="mt-3 flex gap-2">
              <Button size="sm" loading={busy === "paid"} onClick={() => update("paid", { paymentStatus: "PAID", status: props.status === "PENDING" ? "CONFIRMED" : undefined }, "Payment confirmed")}>
                Payment received
              </Button>
              <Button size="sm" variant="secondary" loading={busy === "nopay"} onClick={() => update("nopay", { paymentStatus: "UNPAID", note: "UPI payment not found" }, "Marked as unpaid")}>
                Not received
              </Button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {step && (
            <Button variant="brand" loading={busy === "next"} onClick={() => update("next", { status: step.next }, `Order ${step.label.replace("Mark as ", "").toLowerCase()}`)}>
              {step.label}
            </Button>
          )}
          {props.paymentStatus !== "PAID" && props.paymentStatus !== "AWAITING_CONFIRMATION" && props.status !== "CANCELLED" && (
            <Button variant="secondary" loading={busy === "markpaid"} onClick={() => update("markpaid", { paymentStatus: "PAID" }, "Marked as paid")}>
              Mark as paid{props.paymentMethod === "COD" ? " (COD collected)" : ""}
            </Button>
          )}
          {props.paymentStatus === "PAID" && props.status !== "CANCELLED" && (
            <Button variant="ghost" loading={busy === "refund"} onClick={() => confirm("Mark as refunded? Send the money back to the buyer first.") && update("refund", { paymentStatus: "REFUNDED" }, "Marked as refunded")}>
              Mark refunded
            </Button>
          )}
          {!closed && (
            <Button variant="danger" loading={busy === "cancel"} onClick={() => confirm("Cancel this order? Stock goes back to your inventory.") && update("cancel", { status: "CANCELLED" }, "Order cancelled")}>
              Cancel order
            </Button>
          )}
        </div>

        {props.status !== "CANCELLED" && (
          <form
            className="grid gap-3 border-t border-line pt-5 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              update(
                "tracking",
                { trackingCarrier: carrier || null, trackingNumber: number || null, trackingUrl: url || null, status: ["PENDING", "CONFIRMED", "PROCESSING"].includes(props.status) && number ? "SHIPPED" : undefined },
                "Tracking saved",
              );
            }}
          >
            <Field label="Courier">
              <Select value={carrier} onChange={(e) => setCarrier(e.target.value)}>
                <option value="">Choose…</option>
                {["India Post", "Delhivery", "DTDC", "Blue Dart", "Shiprocket", "Xpressbees", "Ekart", "Professional Couriers", "Other"].map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Tracking number">
              <Input value={number} onChange={(e) => setNumber(e.target.value)} maxLength={60} />
            </Field>
            <Field label="Tracking link (optional)" className="sm:col-span-2">
              <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" maxLength={300} />
            </Field>
            <div className="sm:col-span-2">
              <Button type="submit" variant="secondary" loading={busy === "tracking"}>Save tracking{["PENDING", "CONFIRMED", "PROCESSING"].includes(props.status) ? " & mark shipped" : ""}</Button>
            </div>
          </form>
        )}

        <form
          className="flex gap-2 border-t border-line pt-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (note.trim()) update("note", { note }, "Note added").then(() => setNote(""));
          }}
        >
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a private note to the timeline" maxLength={500} />
          <Button type="submit" variant="secondary" loading={busy === "note"}>Add</Button>
        </form>
      </div>
    </Card>
  );
}
