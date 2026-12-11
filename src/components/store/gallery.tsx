"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { useOptionalStoreTheme } from "./theme-context";
import { cn } from "@/lib/utils";
import { Img } from "@/components/img";

/** Product photos: thumbnails, grid or stacked layout, hover zoom and a full-screen viewer. */
export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const ctx = useOptionalStoreTheme();
  const layout = ctx?.theme.product.gallery ?? "thumbs";
  const zoom = ctx?.theme.product.zoom ?? true;
  const [i, setI] = useState(0);
  const [viewer, setViewer] = useState<number | null>(null);

  if (images.length === 0) {
    return <div className="sf-surface sf-r sf-h grid aspect-square place-items-center text-7xl opacity-20">{name.slice(0, 1)}</div>;
  }

  const mobile = (
    <div className="md:hidden">
      <div
        className="sf-r sf-surface flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
        onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {images.map((src, j) => (
          <button key={src} onClick={() => setViewer(j)} className="w-full shrink-0 snap-center" aria-label={`View photo ${j + 1} full screen`}>
            <Img src={src} alt={j === 0 ? name : ""} priority={j === 0} className="aspect-square w-full object-cover" />
          </button>
        ))}
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex justify-center gap-1.5">
          {images.map((src, j) => (
            <span key={src} className={cn("h-1.5 rounded-full transition-all duration-300", j === i ? "w-6 bg-[var(--sf-primary)]" : "w-1.5 bg-black/15")} />
          ))}
        </div>
      )}
    </div>
  );

  let desktop: React.ReactNode;
  if (layout === "grid" || layout === "stack") {
    desktop = (
      <div className={cn("hidden gap-3 md:grid", layout === "grid" ? "grid-cols-2" : "grid-cols-1")}>
        {images.map((src, j) => (
          <motion.div key={src} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: j * 0.04 }} className={cn(layout === "grid" && j === 0 && "col-span-2")}>
            <ZoomImage src={src} alt={j === 0 ? name : ""} zoom={zoom} onOpen={() => setViewer(j)} />
          </motion.div>
        ))}
      </div>
    );
  } else {
    desktop = (
      <div className="hidden md:sticky md:top-24 md:block md:self-start">
        <div className="relative">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={images[i]} initial={{ opacity: 0, scale: 0.985 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
              <ZoomImage src={images[i]} alt={name} zoom={zoom} onOpen={() => setViewer(i)} />
            </motion.div>
          </AnimatePresence>
        </div>
        {images.length > 1 && (
          <div className="mt-3 grid grid-cols-5 gap-2">
            {images.map((src, j) => (
              <button
                key={src}
                onClick={() => setI(j)}
                onMouseEnter={() => setI(j)}
                className={cn("sf-r-sm relative aspect-square overflow-hidden transition", j === i ? "ring-2 ring-[var(--sf-text)] ring-offset-2 ring-offset-[var(--sf-bg)]" : "opacity-65 hover:opacity-100")}
                aria-label={`Show photo ${j + 1}`}
                aria-current={j === i}
              >
                <Img src={src} alt="" className="size-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={cn(layout !== "thumbs" && "md:self-start")}>
      {mobile}
      {desktop}
      <Lightbox images={images} index={viewer} onChange={setViewer} name={name} />
    </div>
  );
}

/** Image with a magnifier that follows the pointer (mouse only). */
function ZoomImage({ src, alt, zoom, onOpen }: { src: string; alt: string; zoom: boolean; onOpen: () => void }) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="sf-r sf-surface group relative block aspect-square w-full cursor-zoom-in overflow-hidden"
      onPointerMove={(e) => {
        if (!zoom || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        setPos({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
      }}
      onPointerLeave={() => setPos(null)}
      aria-label="Open full-screen photo"
    >
      <Img src={src} alt={alt} priority className="size-full object-cover" />
      {zoom && (
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{ opacity: pos ? 1 : 0, backgroundImage: `url("${src}")`, backgroundSize: "220%", backgroundPosition: pos ? `${pos.x}% ${pos.y}%` : "center" }}
        />
      )}
      <span className="absolute right-3 bottom-3 rounded-full bg-white/90 p-2 text-black opacity-0 shadow transition group-hover:opacity-100">
        <Expand className="size-4" />
      </span>
    </button>
  );
}

function Lightbox({ images, index, onChange, name }: { images: string[]; index: number | null; onChange: (i: number | null) => void; name: string }) {
  const n = images.length;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (index === null) return;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onChange(null);
      if (e.key === "ArrowRight") onChange((index + 1) % n);
      if (e.key === "ArrowLeft") onChange((index - 1 + n) % n);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [index, n, onChange]);

  return (
    <AnimatePresence>
      {index !== null && (
        <motion.div
          ref={ref}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label={`${name} photos`}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/92 outline-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => onChange(null)}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.img
              key={images[index]}
              src={images[index]}
              alt=""
              className="max-h-[88vh] max-w-[92vw] rounded-lg object-contain"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 260, damping: 28 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              onDragEnd={(_, info) => {
                if (info.offset.x < -60) onChange((index + 1) % n);
                else if (info.offset.x > 60) onChange((index - 1 + n) % n);
              }}
              onClick={(e) => e.stopPropagation()}
            />
          </AnimatePresence>
          <button onClick={() => onChange(null)} className="absolute top-4 right-4 rounded-full bg-white/10 p-3 text-white hover:bg-white/20" aria-label="Close"><X className="size-5" /></button>
          {n > 1 && (
            <>
              <button onClick={(e) => { e.stopPropagation(); onChange((index - 1 + n) % n); }} className="absolute left-4 rounded-full bg-white/10 p-3 text-white hover:bg-white/20" aria-label="Previous photo"><ChevronLeft className="size-5" /></button>
              <button onClick={(e) => { e.stopPropagation(); onChange((index + 1) % n); }} className="absolute right-4 rounded-full bg-white/10 p-3 text-white hover:bg-white/20" aria-label="Next photo"><ChevronRight className="size-5" /></button>
              <div className="absolute bottom-5 text-sm text-white/70 tabular-nums">{index + 1} of {n}</div>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
