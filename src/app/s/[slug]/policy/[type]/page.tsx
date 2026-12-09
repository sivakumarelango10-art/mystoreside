import { notFound } from "next/navigation";
import { getStoreBySlug } from "@/lib/storefront";

const MAP = {
  returns: ["Returns & refunds", "returnPolicy"],
  shipping: ["Shipping & delivery", "shippingPolicy"],
  privacy: ["Privacy policy", "privacyPolicy"],
  terms: ["Terms of sale", "termsPolicy"],
} as const;

export async function generateMetadata({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  return { title: MAP[type as keyof typeof MAP]?.[0] ?? "Policy" };
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string; type: string }> }) {
  const { slug, type } = await params;
  const entry = MAP[type as keyof typeof MAP];
  const store = await getStoreBySlug(slug);
  if (!entry || !store) notFound();
  const text = store[entry[1]];
  if (!text) notFound();
  return (
    <article className="mx-auto max-w-2xl px-4 pt-12 sm:px-5">
      <h1 className="font-store text-3xl font-bold">{entry[0]}</h1>
      <div className="mt-6 whitespace-pre-line leading-relaxed text-ink-2">{text}</div>
    </article>
  );
}
