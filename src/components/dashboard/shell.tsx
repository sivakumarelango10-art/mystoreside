"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Boxes, ChartNoAxesColumn, CreditCard, ExternalLink, LayoutGrid, LifeBuoy, LogOut, Menu, Palette,
  Settings, ShoppingBag, ShoppingCart, Tag, Truck, Users, X, Shield, FolderTree, Wand2, Images, Star, MailPlus, Sparkles, UserCog, Zap, Receipt, Mail, Gift,
} from "lucide-react";
import { Logo } from "@/components/ui";
import { SincCredit } from "@/components/brand";
import { cn } from "@/lib/utils";
import { CopyButton } from "@/components/copy-button";
import { NotificationBell } from "./notification-bell";
import { allowed, type Access } from "@/lib/permissions";
import { Img } from "@/components/img";

type Props = {
  store: { name: string; slug: string; url: string; plan: string; logoUrl: string | null };
  user: { name: string; email: string; isAdmin: boolean };
  pendingOrders: number;
  access: Access;
  stores: { id: string; name: string; owner: boolean }[];
  currentStoreId: string;
  children: React.ReactNode;
};

const NAV = [
  { group: "Sell", items: [
    { href: "/dashboard", label: "Home", icon: LayoutGrid, exact: true },
    { href: "/dashboard/orders", label: "Orders", icon: ShoppingBag, badge: true },
    { href: "/dashboard/products", label: "Products", icon: Boxes },
    { href: "/dashboard/categories", label: "Categories", icon: FolderTree },
    { href: "/dashboard/customers", label: "Customers", icon: Users },
  ]},
  { group: "Grow", items: [
    { href: "/dashboard/analytics", label: "Analytics", icon: ChartNoAxesColumn },
    { href: "/dashboard/coupons", label: "Coupons", icon: Tag },
    { href: "/dashboard/sales", label: "Flash sales", icon: Zap },
    { href: "/dashboard/carts", label: "Abandoned carts", icon: ShoppingCart },
    { href: "/dashboard/reviews", label: "Reviews", icon: Star },
    { href: "/dashboard/subscribers", label: "Subscribers", icon: MailPlus },
    { href: "/dashboard/campaigns", label: "Campaigns", icon: Mail },
    { href: "/dashboard/loyalty", label: "Loyalty & referrals", icon: Gift },
  ]},
  { group: "Store", items: [
    { href: "/builder", label: "Store builder", icon: Wand2 },
    { href: "/dashboard/storefront", label: "Storefront settings", icon: Palette },
    { href: "/dashboard/media", label: "Media library", icon: Images },
    { href: "/dashboard/studio", label: "AI Studio", icon: Sparkles },
    { href: "/dashboard/payments", label: "Payments", icon: CreditCard },
    { href: "/dashboard/shipping", label: "Shipping", icon: Truck },
    { href: "/dashboard/tax", label: "Tax", icon: Receipt },
    { href: "/dashboard/settings", label: "Settings", icon: Settings },
    { href: "/dashboard/staff", label: "Staff", icon: UserCog },
    { href: "/dashboard/support", label: "Help & support", icon: LifeBuoy },
  ]},
];

export function DashboardShell({ store, user, pendingOrders, access, stores, currentStoreId, children }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const nav = (
    <nav className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pt-5 pb-4">
        <Link href="/dashboard"><Logo light className="text-lg" /></Link>
        <button className="text-white/60 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className="size-5" /></button>
      </div>
      <div className="mx-3 mb-4 rounded-2xl bg-white/[0.07] p-3 ring-1 ring-white/10">
        <div className="flex items-center gap-2.5">
          <div className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-xl bg-brand font-display text-sm font-bold text-white">
            {store.logoUrl ? <Img src={store.logoUrl} alt="" loading="eager" className="size-full object-cover" /> : store.name.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-white">{store.name}</div>
            <div className="text-xs text-white/50">{access.owner ? `${store.plan} plan` : "Staff account"}</div>
          </div>
        </div>
        {stores.length > 1 && (
          <label className="mt-3 block">
            <span className="sr-only">Switch store</span>
            <select
              value={currentStoreId}
              onChange={async (e) => {
                await fetch("/api/account/store", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ storeId: e.target.value }) });
                router.push("/dashboard");
                router.refresh();
              }}
              className="w-full rounded-lg bg-black/25 px-2 py-1.5 text-xs text-white ring-1 ring-white/10"
            >
              {stores.map((s) => <option key={s.id} value={s.id} className="text-ink">{s.name}{s.owner ? "" : " (staff)"}</option>)}
            </select>
          </label>
        )}
        <a href={store.url} target="_blank" rel="noreferrer" className="mt-3 flex items-center justify-between rounded-lg bg-black/20 px-2.5 py-1.5 text-xs text-white/70 hover:text-white">
          <span className="truncate">{store.url.replace(/^https?:\/\//, "")}</span>
          <ExternalLink className="size-3.5 shrink-0" />
        </a>
      </div>
      <div className="flex-1 space-y-5 overflow-y-auto px-3 pb-4 [scrollbar-color:rgb(238_243_255/0.2)_transparent] [scrollbar-width:thin]">
        {NAV.map((g) => ({ ...g, items: g.items.filter((it) => allowed(access, it.href)) })).filter((g) => g.items.length > 0).map((g) => (
          <div key={g.group}>
            <div className="px-3 pb-1.5 text-xs font-medium text-mist/40">{g.group}</div>
            {g.items.map((it) => {
              const active = it.exact ? pathname === it.href : pathname === it.href || pathname.startsWith(`${it.href}/`);
              const Icon = it.icon;
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                    active ? "text-ink" : "text-mist/70 hover:bg-white/[0.07] hover:text-mist",
                  )}
                >
                  {active && <motion.span layoutId="dash-nav" className="absolute inset-0 rounded-xl bg-mist shadow-[0_6px_18px_-8px_rgb(0_0_0/0.5)]" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
                  <Icon className="relative size-4 transition-transform group-hover:scale-110" />
                  <span className="relative flex-1">{it.label}</span>
                  {"badge" in it && it.badge && pendingOrders > 0 && (
                    <span className="relative rounded-full bg-brand px-1.5 text-[11px] font-bold text-white">{pendingOrders}</span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
        {user.isAdmin && (
          <Link href="/admin" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-amber-300 hover:bg-white/[0.07]">
            <Shield className="size-4" /> Platform admin
          </Link>
        )}
      </div>
      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-2 px-2">
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm text-white">{user.name}</div>
            <div className="truncate text-xs text-white/45">{user.email}</div>
          </div>
          <button onClick={logout} className="rounded-lg p-2 text-white/55 hover:bg-white/10 hover:text-white" aria-label="Log out" title="Log out">
            <LogOut className="size-4" />
          </button>
        </div>
        <SincCredit tone="dark" className="mt-2 px-2" />
      </div>
    </nav>
  );

  return (
    <div className="min-h-dvh bg-paper">
      <aside className="no-print fixed inset-y-0 left-0 z-40 hidden w-64 bg-night lg:block">
        <div className="pointer-events-none absolute -bottom-24 -left-24 size-72 rounded-full bg-brand/20 blur-3xl" />
        <div className="relative h-full">{nav}</div>
      </aside>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside className="absolute inset-y-0 left-0 w-72 bg-night" initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", stiffness: 380, damping: 38 }}>{nav}</motion.aside>
          </div>
        )}
      </AnimatePresence>
      <div className="lg:pl-64 print:pl-0">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-paper/80 px-4 backdrop-blur-xl sm:px-6">
          <button className="rounded-lg p-1.5 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="size-5" /></button>
          <div className="hidden min-w-0 items-center gap-2 text-sm text-muted sm:flex">
            <span>Your store link</span>
            <code className="truncate rounded-md bg-sand px-2 py-0.5 text-ink">{store.url.replace(/^https?:\/\//, "")}</code>
            <CopyButton text={store.url} label="Copy" />
          </div>
          <div className="ml-auto flex items-center gap-2">
{allowed(access, "/builder") && (
            <Link href="/builder" className="hidden items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-sm font-semibold text-white transition hover:bg-night sm:flex"><Wand2 className="size-4" /> Customize store</Link>
            )}
            <NotificationBell />
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
