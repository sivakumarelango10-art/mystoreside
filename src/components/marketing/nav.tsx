import Link from "next/link";
import { Logo, LinkButton } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";

export async function MarketingNav() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
        <Link href="/"><Logo /></Link>
        <nav className="hidden items-center gap-6 text-sm font-medium text-ink-2 md:flex">
          <Link href="/#how" className="hover:text-ink">How it works</Link>
          <Link href="/pricing" className="hover:text-ink">Pricing</Link>
          <Link href="/tools" className="hover:text-ink">Free tools</Link>
          <Link href="/s/demo-threads" className="hover:text-ink">Demo store</Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <LinkButton href={user.role === "ADMIN" ? "/admin" : "/dashboard"} size="sm">Go to dashboard</LinkButton>
          ) : (
            <>
              <Link href="/login" className="px-3 text-sm font-semibold text-ink-2 hover:text-ink">Log in</Link>
              <LinkButton href="/signup" variant="brand" size="sm">Start free</LinkButton>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function MarketingFooter() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-muted">A store link for people who sell on Instagram and WhatsApp. Built for India: UPI, COD and pincode-ready checkout, zero commission.</p>
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-muted">Product</div>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/pricing">Pricing</Link></li>
            <li><Link href="/tools">Free seller tools</Link></li>
            <li><Link href="/s/demo-threads">Demo store</Link></li>
          </ul>
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-muted">Account</div>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/signup">Create a store</Link></li>
            <li><Link href="/login">Log in</Link></li>
            <li><Link href="/forgot-password">Reset password</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line py-5 text-center text-xs text-muted">© {new Date().getFullYear()} Storehub</div>
    </footer>
  );
}
