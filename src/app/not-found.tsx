import Link from "next/link";
import { SincCredit } from "@/components/brand";
import { Logo } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-paper p-6 text-center">
      <div>
        <Logo />
        <h1 className="h-display mt-8 text-5xl">Page not found</h1>
        <p className="mt-3 text-muted">The link may be broken, or the store has moved.</p>
        <Link href="/" className="mt-6 inline-block font-semibold text-brand">Back to Storehub</Link>
        <div className="mt-10"><SincCredit /></div>
      </div>
    </div>
  );
}
