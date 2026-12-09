import Link from "next/link";
import { formatINR } from "@/lib/money";
import { cn } from "@/lib/utils";

export type CardProduct = {
  id: string;
  slug: string;
  name: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  trackStock: boolean;
  image: string | null;
};

export function ProductCard({ p, base, large }: { p: CardProduct; base: string; large?: boolean }) {
  const soldOut = p.trackStock && p.stock <= 0;
  const off = p.compareAtPrice && p.compareAtPrice > p.price ? Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100) : 0;
  return (
    <Link href={`${base}/p/${p.slug}`} className="group block">
      <div className={cn("relative overflow-hidden rounded-2xl bg-[#f4f1ec]", large ? "aspect-[4/5]" : "aspect-square")}>
        {p.image ? (
          <img src={p.image} alt={p.name} loading="lazy" className={cn("size-full object-cover transition duration-500 group-hover:scale-[1.04]", soldOut && "opacity-60")} />
        ) : (
          <div className="grid size-full place-items-center font-store text-4xl font-bold text-black/15">{p.name.slice(0, 1)}</div>
        )}
        {off > 0 && !soldOut && <span className="btn-store absolute top-2 left-2 rounded-full px-2 py-0.5 text-[11px] font-bold">{off}% off</span>}
        {soldOut && <span className="absolute top-2 left-2 rounded-full bg-black/75 px-2 py-0.5 text-[11px] font-bold text-white">Sold out</span>}
      </div>
      <div className="mt-2.5 px-0.5">
        <h3 className="line-clamp-2 text-sm leading-snug text-ink-2 sm:text-[15px]">{p.name}</h3>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="font-semibold">{formatINR(p.price)}</span>
          {off > 0 && <span className="text-xs text-muted line-through">{formatINR(p.compareAtPrice!)}</span>}
        </div>
      </div>
    </Link>
  );
}
