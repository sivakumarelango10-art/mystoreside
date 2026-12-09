import Link from "next/link";

export default function StoreNotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="h-display text-3xl">We couldn't find that</h1>
      <p className="mt-2 text-muted">The page or product may have moved or sold out.</p>
      <Link href="/" className="mt-6 inline-block font-semibold underline underline-offset-4">Go to StoreHub</Link>
    </div>
  );
}
