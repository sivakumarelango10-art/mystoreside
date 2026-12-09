"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [i, setI] = useState(0);
  if (images.length === 0) {
    return <div className="grid aspect-square place-items-center rounded-3xl bg-[#f4f1ec] font-store text-7xl font-bold text-black/10">{name.slice(0, 1)}</div>;
  }
  return (
    <div className="md:sticky md:top-24 md:self-start">
      <div className="flex snap-x snap-mandatory overflow-x-auto rounded-3xl bg-[#f4f1ec] [scrollbar-width:none] md:hidden"
        onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {images.map((src) => <img key={src} src={src} alt={name} className="aspect-square w-full shrink-0 snap-center object-cover" />)}
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex justify-center gap-1.5 md:hidden">
          {images.map((src, j) => <span key={src} className={cn("h-1.5 rounded-full transition-all", j === i ? "btn-store w-5" : "w-1.5 bg-black/15")} />)}
        </div>
      )}
      <div className="hidden md:block">
        <div className="aspect-square overflow-hidden rounded-3xl bg-[#f4f1ec]">
          <img src={images[i]} alt={name} className="size-full object-cover" />
        </div>
        {images.length > 1 && (
          <div className="mt-3 grid grid-cols-5 gap-2">
            {images.map((src, j) => (
              <button key={src} onClick={() => setI(j)} className={cn("aspect-square overflow-hidden rounded-xl ring-offset-2", j === i ? "ring-2 ring-black" : "opacity-70 hover:opacity-100")} aria-label={`Photo ${j + 1}`}>
                <img src={src} alt="" className="size-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
