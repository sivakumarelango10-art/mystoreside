"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ImagePlus, Loader2, Trash2, UploadCloud, X } from "lucide-react";
import { api, ClientApiError } from "@/lib/client";
import { useToast } from "@/components/toast";
import { cn } from "@/lib/utils";
import { Img } from "@/components/img";

export type MediaItem = { id: string; url: string; name: string; size: number; type: string; createdAt: string };
const isVideo = (m: Pick<MediaItem, "type" | "url">) => m.type.startsWith("video") || /\.(mp4|webm)(\?|$)/i.test(m.url);

function kb(n: number) {
  return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

/** The store's image library: upload by click, drop or paste; pick one when `onPick` is given. */
export function MediaLibrary({ onPick, selected, compact, only }: { onPick?: (url: string) => void; selected?: string; compact?: boolean; only?: "image" | "video" }) {
  const toast = useToast();
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [limit, setLimit] = useState(0);
  const [uploading, setUploading] = useState(0);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api<{ items: MediaItem[]; limit: number }>("/api/media")
      .then((r) => {
        setItems(r.items);
        setLimit(r.limit);
      })
      .catch(() => setItems([]));
  }, []);

  const upload = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
      if (!list.length) return toast("Choose a JPG, PNG, WebP or GIF image.", "error");
      setUploading((n) => n + list.length);
      for (const f of list) {
        try {
          const fd = new FormData();
          fd.append("file", f);
          const res = await fetch("/api/media", { method: "POST", body: fd, credentials: "same-origin" });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new ClientApiError(res.status, data.error ?? "Upload failed");
          setItems((x) => [data.item as MediaItem, ...(x ?? [])]);
          if (list.length === 1 && onPick) onPick(data.item.url);
        } catch (e) {
          toast(e instanceof Error ? e.message : "Upload failed", "error");
        } finally {
          setUploading((n) => n - 1);
        }
      }
    },
    [onPick, toast],
  );

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []);
      if (files.length) upload(files);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [upload]);

  async function remove(it: MediaItem) {
    if (!confirm(`Delete "${it.name}"? Places that use it will show a placeholder instead.`)) return;
    try {
      await api(`/api/media/${it.id}`, { method: "DELETE" });
      setItems((x) => (x ?? []).filter((m) => m.id !== it.id));
      toast(isVideo(it) ? "Video deleted" : "Image deleted");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not delete", "error");
    }
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        upload(e.dataTransfer.files);
      }}
      className="relative"
    >
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => e.target.files && upload(e.target.files)} />
      <button
        type="button"
        onClick={() => input.current?.click()}
        className={cn(
          "flex w-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed px-4 text-center transition",
          compact ? "py-5" : "py-9",
          dragging ? "border-brand bg-brand-soft" : "border-line hover:border-ink/30 hover:bg-sand/60",
        )}
      >
        <UploadCloud className="size-6 text-brand" />
        <span className="text-sm font-semibold">Upload images</span>
        <span className="text-xs text-muted">Drop files here, click to browse or paste. Up to 4 MB each.</span>
      </button>

      <div className="mt-2 flex justify-between text-xs text-muted">
        <span>{items ? `${items.length} of ${limit} files` : "Loading your media"}</span>
        {uploading > 0 && (
          <span className="flex items-center gap-1 text-ink-2">
            <Loader2 className="size-3 animate-spin" /> Uploading {uploading}
          </span>
        )}
      </div>

      <div className={cn("mt-3 grid gap-2.5", compact ? "grid-cols-3" : "grid-cols-3 sm:grid-cols-4 lg:grid-cols-6")}>
        {items === null &&
          Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton aspect-square" />)}
        <AnimatePresence initial={false}>
          {items?.filter((it) => !only || (only === "video") === isVideo(it)).map((it) => {
            const on = selected === it.url;
            return (
              <motion.div
                key={it.id}
                layout
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className={cn("group relative aspect-square overflow-hidden rounded-xl bg-sand ring-offset-2", on && "ring-2 ring-brand")}
              >
                <button
                  type="button"
                  onClick={() => onPick?.(it.url)}
                  className={cn("size-full", onPick ? "cursor-pointer" : "cursor-default")}
                  aria-label={onPick ? `Use ${it.name}` : it.name}
                  title={`${it.name}, ${kb(it.size)}`}
                >
                  {isVideo(it) ? (
                    <video src={it.url} muted playsInline preload="metadata" className="size-full object-cover" onMouseEnter={(e) => e.currentTarget.play().catch(() => {})} onMouseLeave={(e) => e.currentTarget.pause()} />
                  ) : (
                    <Img src={it.url} alt="" loading="lazy" className="size-full object-cover transition duration-300 group-hover:scale-105" />
                  )}
                  {isVideo(it) && <span className="pointer-events-none absolute bottom-1.5 left-1.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white">Video</span>}
                </button>
                {on && (
                  <span className="pointer-events-none absolute top-1.5 left-1.5 grid size-6 place-items-center rounded-full bg-brand text-white">
                    <Check className="size-3.5" />
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => remove(it)}
                  className="absolute top-1.5 right-1.5 rounded-full bg-black/60 p-1.5 text-white opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
                  aria-label={`Delete ${it.name}`}
                >
                  <Trash2 className="size-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      {items?.length === 0 && (
        <p className="mt-2 text-center text-sm text-muted">
          <ImagePlus className="mr-1 inline size-4" />
          Images you upload here and on products appear in this library.
        </p>
      )}
      <AnimatePresence>
        {dragging && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-0 grid place-items-center rounded-2xl bg-brand/10 text-sm font-semibold text-brand-dark ring-2 ring-brand">
            Drop to upload
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Modal wrapper used by image fields in the builder. */
export function MediaPickerModal({ open, onClose, onPick, selected }: { open: boolean; onClose: () => void; onPick: (url: string) => void; selected?: string }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] grid place-items-center bg-ink/50 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Media library"
            onClick={(e) => e.stopPropagation()}
            initial={{ y: 30, scale: 0.97, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 20, scale: 0.98, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            className="max-h-[86vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="h-display text-2xl">Media library</h2>
              <button onClick={onClose} className="rounded-full p-2 hover:bg-sand" aria-label="Close">
                <X className="size-5" />
              </button>
            </div>
            <MediaLibrary
              only="image"
              selected={selected}
              onPick={(u) => {
                onPick(u);
                onClose();
              }}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
