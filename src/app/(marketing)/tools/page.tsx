import { SellerTools } from "@/components/marketing/seller-tools";

export const metadata = {
  title: "Free seller tools",
  description: "Free calculators for Indian online sellers: discount profit, reseller margin, GST, and WhatsApp order links.",
};

export default function ToolsPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-16">
      <h1 className="h-display text-5xl">Free tools for sellers</h1>
      <p className="mt-3 max-w-xl text-lg text-muted">Quick maths for pricing, discounts and GST. No signup, nothing saved.</p>
      <SellerTools />
    </div>
  );
}
