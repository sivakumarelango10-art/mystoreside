import Link from "next/link";
import { Logo } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { NavBar } from "./nav-bar";

export async function MarketingNav() {
  const user = await getCurrentUser();
  return <NavBar dashboardHref={user ? (user.role === "ADMIN" ? "/admin" : "/dashboard") : null} />;
}

export function MarketingFooter() {
  return (
    <footer className="mt-24 bg-ink text-cream/80">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-cream/60">A store for people who sell on Instagram and WhatsApp. Built for India with UPI, COD and pincode-ready checkout, and zero commission.</p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-cream">Product</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/pricing" className="hover:text-cream">Pricing</Link></li>
            <li><Link href="/tools" className="hover:text-cream">Free seller tools</Link></li>
            <li><Link href="/s/demo-threads" className="hover:text-cream">Demo store</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-cream">Account</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/signup" className="hover:text-cream">Create a store</Link></li>
            <li><Link href="/login" className="hover:text-cream">Log in</Link></li>
            <li><Link href="/forgot-password" className="hover:text-cream">Reset password</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-cream/10 py-6 text-center text-xs text-cream/45">© {new Date().getFullYear()} Storehub. Made for sellers across India.</div>
    </footer>
  );
}
