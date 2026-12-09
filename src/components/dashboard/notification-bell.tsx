"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, Package, AlertTriangle, IndianRupee, Info } from "lucide-react";
import { api } from "@/lib/client";
import { timeAgo, cn } from "@/lib/utils";

type Item = { id: string; kind: string; title: string; body: string | null; link: string | null; read: boolean; createdAt: string };
const ICONS: Record<string, typeof Bell> = { order: Package, low_stock: AlertTriangle, payment: IndianRupee, system: Info };

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<{ items: Item[]; unread: number }>({ items: [], unread: 0 });
  const ref = useRef<HTMLDivElement>(null);

  const load = useCallback(() => {
    api<{ items: Item[]; unread: number }>("/api/notifications").then(setData).catch(() => {});
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  async function markAll() {
    await api("/api/notifications", { body: {} });
    load();
  }

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="relative rounded-full p-2 hover:bg-sand" aria-label="Notifications">
        <Bell className="size-5" />
        {data.unread > 0 && (
          <span className="absolute top-1 right-1 grid min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">
            {data.unread > 9 ? "9+" : data.unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-line bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="font-semibold">Notifications</span>
            {data.unread > 0 && <button onClick={markAll} className="text-xs font-semibold text-brand">Mark all read</button>}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {data.items.length === 0 && <p className="px-4 py-8 text-center text-sm text-muted">You're all caught up.</p>}
            {data.items.map((n) => {
              const Icon = ICONS[n.kind] ?? Info;
              const inner = (
                <div className={cn("flex gap-3 px-4 py-3 hover:bg-paper", !n.read && "bg-brand-soft/40")}>
                  <Icon className="mt-0.5 size-4 shrink-0 text-ink-2" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium">{n.title}</div>
                    {n.body && <div className="mt-0.5 line-clamp-2 text-xs text-muted">{n.body}</div>}
                    <div className="mt-1 text-[11px] text-muted">{timeAgo(n.createdAt)}</div>
                  </div>
                </div>
              );
              return n.link ? (
                <Link key={n.id} href={n.link} onClick={() => { setOpen(false); if (!n.read) api("/api/notifications", { body: { id: n.id } }).then(load); }}>
                  {inner}
                </Link>
              ) : (
                <div key={n.id}>{inner}</div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
