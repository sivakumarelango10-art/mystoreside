import Link from "next/link";
import { Logo } from "@/components/ui";
import { SINC, SincCredit } from "@/components/brand";
import { getCurrentUser } from "@/lib/auth";
import { NavBar } from "./nav-bar";

export async function MarketingNav() {
  const user = await getCurrentUser();
  return <NavBar dashboardHref={user ? (user.role === "ADMIN" ? "/admin" : "/dashboard") : null} />;
}

export function MarketingFooter() {
  return (
    <footer className="mt-24 bg-ink text-mist/80">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-mist/60">A store for people who sell on Instagram and WhatsApp. Built for India with UPI, COD and pincode-ready checkout, and zero commission.</p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-mist/60">
            Storehub is built by{" "}
            <a href={SINC.url} target="_blank" rel="noopener" className="font-semibold text-mist underline decoration-brand decoration-2 underline-offset-4 hover:decoration-haldi">SINC</a>
            , the {SINC.fullName}.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-mist">Product</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/pricing" className="hover:text-mist">Pricing</Link></li>
            <li><Link href="/tools" className="hover:text-mist">Free seller tools</Link></li>
            <li><Link href="/s/demo-threads" className="hover:text-mist">Demo store</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-mist">Account</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/signup" className="hover:text-mist">Create a store</Link></li>
            <li><Link href="/login" className="hover:text-mist">Log in</Link></li>
            <li><Link href="/forgot-password" className="hover:text-mist">Reset password</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-mist/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-6 text-xs text-mist/45 sm:flex-row">
          <span className="flex flex-col items-center gap-1 sm:flex-row sm:gap-3">
            <span>© {new Date().getFullYear()} Storehub. Made for sellers across India.</span>
            <SincCredit tone="dark" />
          </span>
          <nav aria-label="Legal" className="flex gap-5 [&_a]:inline-block [&_a]:py-2">
            <Link href="/privacy" className="hover:text-mist">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-mist">Terms and Conditions</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
