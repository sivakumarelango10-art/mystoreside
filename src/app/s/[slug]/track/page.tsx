import { TrackForm } from "@/components/store/track-form";

export const metadata = { title: "Track your order" };

export default async function TrackPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <div className="mx-auto max-w-md px-4 pt-14 sm:px-5">
      <h1 className="font-store text-3xl font-bold">Track your order</h1>
      <p className="mt-1 text-muted">Enter the order number from your confirmation and the phone number you ordered with.</p>
      <TrackForm slug={slug} />
    </div>
  );
}
