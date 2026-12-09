"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { DragDropProvider } from "@dnd-kit/react";
import { isSortable, useSortable } from "@dnd-kit/react/sortable";
import {
  ArrowLeft, Check, ChevronLeft, CloudOff, Code2, Copy, ExternalLink, Eye, EyeOff, GripVertical, LayoutPanelTop, Loader2, Lock, Monitor, MoreHorizontal,
  History, Paintbrush, Plus, Redo2, Rows3, Smartphone, Sparkles, Tablet, Trash2, Undo2, X,
} from "lucide-react";
import { api } from "@/lib/client";
import { useToast } from "@/components/toast";
import { newSection, type Section, type SectionType, type Theme } from "@/lib/theme/schema";
import { TEMPLATES, applyTemplate, templateTheme } from "@/lib/theme/templates";
import { BODY_FONTS, HEADING_FONTS, headingFont } from "@/lib/theme/fonts";
import { SECTION_META, SECTION_ORDER, sectionTitle, type Field } from "./meta";
import { ColorField, FieldControl, ImageField, Label, Segmented, Toggle, inputCls, type Ctx } from "./fields";
import type { PreviewMessage } from "./preview-client";
import { cn } from "@/lib/utils";

type Device = "desktop" | "tablet" | "mobile";
type Tab = "sections" | "design" | "templates" | "layout" | "code";
type Hist = { past: Theme[]; present: Theme; future: Theme[] };
type Act = { type: "push" | "replace" | "reset"; theme: Theme } | { type: "undo" | "redo" };

function reducer(h: Hist, a: Act): Hist {
  switch (a.type) {
    case "push":
      return { past: [...h.past, h.present].slice(-80), present: a.theme, future: [] };
    case "replace":
      return { ...h, present: a.theme, future: [] };
    case "reset":
      return { past: [], present: a.theme, future: [] };
    case "undo":
      return h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] } : h;
    case "redo":
      return h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h;
  }
}

const uid = (type: string) => `${type}-${Math.random().toString(36).slice(2, 7)}`;

type Props = {
  initialTheme: Theme;
  publishedAt: string | null;
  hasUnpublished: boolean;
  store: { name: string; slug: string; url: string; plan: string };
  premium: boolean;
  categories: { id: string; name: string }[];
};

export function Builder({ initialTheme, publishedAt: initialPublishedAt, hasUnpublished, store, premium, categories }: Props) {
  const toast = useToast();
  const [hist, dispatch] = useReducer(reducer, { past: [], present: initialTheme, future: [] });
  const theme = hist.present;
  const last = useRef({ key: "", at: 0 });
  const [tab, setTab] = useState<Tab>("sections");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [view, setView] = useState<"home" | "product">("home");
  const [popupPreview, setPopupPreview] = useState(false);
  const [save, setSave] = useState<"saved" | "saving" | "dirty" | "error">("saved");
  const [publishedAt, setPublishedAt] = useState(initialPublishedAt);
  const [unpublished, setUnpublished] = useState(hasUnpublished);
  const [publishing, setPublishing] = useState(false);
  const [burst, setBurst] = useState(0);
  const [retry, setRetry] = useState(0);
  const failed = useRef(false);
  const [mobilePane, setMobilePane] = useState<"edit" | "preview">("edit");
  const [historyOpen, setHistoryOpen] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const ready = useRef(false);
  const scrollNext = useRef(false);
  const savedJson = useRef(JSON.stringify(initialTheme));
  const ctx: Ctx = { categories };

  /** Every edit goes through here. Rapid edits to the same field collapse into one undo step. */
  const update = useCallback((fn: (t: Theme) => Theme, key = "") => {
    const now = Date.now();
    const coalesce = key !== "" && key === last.current.key && now - last.current.at < 900;
    last.current = { key, at: now };
    dispatch({ type: coalesce ? "replace" : "push", theme: fn(structuredClone(hist.present)) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hist.present]);

  // live preview
  const post = useCallback(() => {
    if (!ready.current) return;
    const msg: PreviewMessage = { type: "sh:theme", theme, selectedId, view, popup: popupPreview, scroll: scrollNext.current };
    scrollNext.current = false;
    frame.current?.contentWindow?.postMessage(msg, location.origin);
  }, [theme, selectedId, view, popupPreview]);
  useEffect(post, [post]);
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== location.origin) return;
      if (e.data?.type === "sh:ready") {
        ready.current = true;
        post();
      }
      if (e.data?.type === "sh:select" && typeof e.data.id === "string") {
        setTab("sections");
        setSelectedId(e.data.id);
        setMobilePane("edit");
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [post]);

  // autosave the draft
  useEffect(() => {
    const json = JSON.stringify(theme);
    if (json === savedJson.current) return;
    if (!failed.current) setSave("dirty");
    const t = setTimeout(async () => {
      if (!failed.current) setSave("saving");
      try {
        await api("/api/storefront/theme", { method: "PUT", body: { theme } });
        savedJson.current = json;
        failed.current = false;
        setSave("saved");
        setUnpublished(true);
      } catch (e) {
        // tell the merchant once, then keep retrying quietly
        if (!failed.current) toast(e instanceof Error ? e.message : "Could not save your changes", "error");
        failed.current = true;
        setSave("error");
        setTimeout(() => setRetry((r) => r + 1), 5000);
      }
    }, retry ? 0 : 900);
    return () => clearTimeout(t);
  }, [theme, toast, retry]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (save === "dirty" || save === "saving") e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [save]);

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "TEXTAREA" || (tag === "INPUT" && (e.target as HTMLInputElement).type === "text")) return;
      if (e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        dispatch({ type: "undo" });
      } else if ((e.key.toLowerCase() === "z" && e.shiftKey) || e.key.toLowerCase() === "y") {
        e.preventDefault();
        dispatch({ type: "redo" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function publish() {
    setPublishing(true);
    try {
      const r = await api<{ publishedAt: string }>("/api/storefront/theme/publish", { method: "POST", body: { theme } });
      savedJson.current = JSON.stringify(theme);
      setSave("saved");
      setPublishedAt(r.publishedAt);
      setUnpublished(false);
      setBurst((b) => b + 1);
      toast("Published. Your store is updated.");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not publish", "error");
    } finally {
      setPublishing(false);
    }
  }

  async function discard() {
    if (!confirm("Throw away every change since you last published?")) return;
    try {
      const r = await api<{ theme: Theme }>("/api/storefront/theme", { method: "DELETE" });
      savedJson.current = JSON.stringify(r.theme);
      dispatch({ type: "reset", theme: r.theme });
      setSelectedId(null);
      setUnpublished(false);
      setSave("saved");
      toast("Changes discarded");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not discard", "error");
    }
  }

  /** Loads an older published version, into the draft or straight onto the live store. */
  async function restore(id: string, live: boolean) {
    try {
      const r = await api<{ theme: Theme; publishedAt: string | null }>(`/api/storefront/theme/versions/${id}/restore`, { body: { publish: live } });
      dispatch({ type: "push", theme: r.theme });
      setSelectedId(null);
      if (live && r.publishedAt) {
        savedJson.current = JSON.stringify(r.theme);
        setSave("saved");
        setPublishedAt(r.publishedAt);
        setUnpublished(false);
        toast("Rolled back. Your live store shows this version again.");
      } else {
        savedJson.current = JSON.stringify(r.theme);
        setSave("saved");
        setUnpublished(true);
        toast("Version loaded into your draft. Publish when you're happy, or press Ctrl+Z to undo.");
      }
      setHistoryOpen(false);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not load that version", "error");
    }
  }

  const select = (id: string | null) => {
    scrollNext.current = Boolean(id);
    setSelectedId(id);
    if (id) setView("home");
  };

  const widths: Record<Device, string> = { desktop: "100%", tablet: "820px", mobile: "390px" };
  const headingFontsHref = useMemo(
    () => `https://fonts.googleapis.com/css2?${HEADING_FONTS.map((f) => `family=${f.family.replace(/ /g, "+")}:wght@${f.weights.split(";").pop()}`).join("&")}&display=swap`,
    [],
  );

  const TABS: { id: Tab; label: string; short?: string; icon: typeof Rows3 }[] = [
    { id: "sections", label: "Sections", icon: Rows3 },
    { id: "design", label: "Design", icon: Paintbrush },
    { id: "templates", label: "Templates", icon: Sparkles },
    { id: "layout", label: "Header & pages", short: "Pages", icon: LayoutPanelTop },
    { id: "code", label: "Code", icon: Code2 },
  ];

  return (
    <div className="flex h-dvh flex-col bg-[#EEE9E1] text-ink">
      <link rel="stylesheet" href={headingFontsHref} precedence="default" />

      {/* top bar */}
      <header className="z-20 flex h-14 shrink-0 items-center gap-2 border-b border-line bg-white px-3 sm:gap-3 sm:px-4">
        <Link href="/dashboard/storefront" className="flex items-center gap-1.5 rounded-full px-2 py-1.5 text-sm font-medium text-ink-2 hover:bg-sand" aria-label="Back to dashboard">
          <ArrowLeft className="size-4" />
          <span className="max-sm:hidden">Exit</span>
        </Link>
        <div className="h-6 w-px bg-line max-sm:hidden" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{store.name}</p>
          <SaveStatus state={save} unpublished={unpublished} publishedAt={publishedAt} />
        </div>

        <div className="mx-auto hidden items-center gap-1 rounded-full bg-sand p-1 md:flex">
          {(["home", "product"] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} className={cn("relative rounded-full px-3 py-1 text-xs font-semibold", view === v ? "text-ink" : "text-muted")}>
              {view === v && <motion.span layoutId="view-pill" className="absolute inset-0 rounded-full bg-white shadow-sm" />}
              <span className="relative">{v === "home" ? "Homepage" : "Product page"}</span>
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <div className="hidden items-center rounded-full bg-sand p-1 lg:flex" role="radiogroup" aria-label="Preview size">
            {([["desktop", Monitor], ["tablet", Tablet], ["mobile", Smartphone]] as const).map(([d, Icon]) => (
              <button key={d} role="radio" aria-checked={device === d} aria-label={`${d} preview`} onClick={() => setDevice(d)} className={cn("relative rounded-full p-1.5", device === d ? "text-ink" : "text-muted hover:text-ink")}>
                {device === d && <motion.span layoutId="device-pill" className="absolute inset-0 rounded-full bg-white shadow-sm" />}
                <Icon className="relative size-4" />
              </button>
            ))}
          </div>
          <IconBtn label="Undo (Ctrl+Z)" disabled={!hist.past.length} onClick={() => dispatch({ type: "undo" })}><Undo2 className="size-4" /></IconBtn>
          <IconBtn label="Redo (Ctrl+Shift+Z)" disabled={!hist.future.length} onClick={() => dispatch({ type: "redo" })}><Redo2 className="size-4" /></IconBtn>
          <MoreMenu onDiscard={discard} canDiscard={unpublished} url={store.url} onHistory={() => setHistoryOpen(true)} />
          <VersionHistory open={historyOpen} onClose={() => setHistoryOpen(false)} onRestore={restore} />
          <div className="relative">
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={publish}
              disabled={publishing || (!unpublished && save === "saved")}
              className="flex h-9 items-center gap-1.5 rounded-full bg-brand px-4 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:bg-ink/15 disabled:text-ink/50"
            >
              {publishing ? <Loader2 className="size-4 animate-spin" /> : !unpublished && save === "saved" ? <Check className="size-4" /> : null}
              {!unpublished && save === "saved" ? "Published" : "Publish"}
            </motion.button>
            <Burst k={burst} />
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* editor panel */}
        <aside className={cn("flex w-full shrink-0 flex-col border-r border-line bg-[#FBF9F5] lg:w-[380px]", mobilePane === "preview" && "max-lg:hidden")}>
          <nav className="grid shrink-0 grid-cols-5 border-b border-line px-1 pt-1.5" aria-label="Builder panels">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setTab(t.id);
                  if (t.id !== "sections") setSelectedId(null);
                  setPopupPreview(false);
                }}
                className={cn("relative flex min-w-0 flex-col items-center gap-1 px-1 pt-1.5 pb-2 text-[11.5px] leading-tight font-semibold transition", tab === t.id ? "text-ink" : "text-muted hover:text-ink")}
                aria-current={tab === t.id}
                aria-label={t.label}
                title={t.label}
              >
                <t.icon className="size-[18px]" />
                <span className="max-w-full truncate">{t.short ?? t.label}</span>
                {tab === t.id && <motion.span layoutId="tab-line" className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand" />}
              </button>
            ))}
          </nav>
          <div className="relative min-h-0 flex-1 overflow-y-auto">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={tab + (tab === "sections" && selectedId ? ":edit" : "")} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.18 }} className="p-4 pb-24">
                {tab === "sections" &&
                  (selectedId && theme.sections.some((s) => s.id === selectedId) ? (
                    <SectionSettings section={theme.sections.find((s) => s.id === selectedId)!} update={update} back={() => setSelectedId(null)} ctx={ctx} premium={premium} />
                  ) : (
                    <SectionsPanel theme={theme} update={update} select={select} premium={premium} />
                  ))}
                {tab === "design" && <DesignPanel theme={theme} update={update} />}
                {tab === "templates" && (
                  <TemplatesPanel
                    current={theme.template}
                    apply={(key) => {
                      update((t) => applyTemplate(t, key));
                      setSelectedId(null);
                      toast(`Applied ${TEMPLATES.find((x) => x.key === key)?.name}. Press Ctrl+Z to undo.`);
                    }}
                  />
                )}
                {tab === "layout" && <LayoutPanel theme={theme} update={update} ctx={ctx} premium={premium} onPopupFocus={setPopupPreview} setView={setView} />}
                {tab === "code" && <CodePanel theme={theme} update={update} premium={premium} />}
              </motion.div>
            </AnimatePresence>
          </div>
          <button onClick={() => setMobilePane("preview")} className="m-3 flex h-11 items-center justify-center gap-2 rounded-full bg-ink text-sm font-semibold text-white lg:hidden">
            <Eye className="size-4" /> Preview
          </button>
        </aside>

        {/* live preview */}
        <main className={cn("relative min-w-0 flex-1 overflow-hidden", mobilePane === "edit" && "max-lg:hidden")} style={{ backgroundImage: "radial-gradient(rgb(23 20 15 / 0.09) 1px, transparent 1px)", backgroundSize: "16px 16px" }}>
          <div className="flex h-full items-stretch justify-center p-0 lg:p-5">
            <motion.div
              animate={{ width: widths[device] }}
              transition={{ type: "spring", stiffness: 260, damping: 32 }}
              className={cn("relative h-full max-w-full overflow-hidden bg-white shadow-[0_30px_80px_-30px_rgb(23_20_15/0.45)] lg:rounded-2xl", device !== "desktop" && "lg:rounded-[28px] lg:ring-8 lg:ring-ink")}
            >
              <iframe ref={frame} src="/builder/preview" title="Store preview" className="size-full border-0" />
            </motion.div>
          </div>
          <button onClick={() => setMobilePane("edit")} className="absolute bottom-4 left-1/2 flex h-11 -translate-x-1/2 items-center gap-2 rounded-full bg-ink px-6 text-sm font-semibold text-white shadow-lg lg:hidden">
            <Paintbrush className="size-4" /> Edit
          </button>
        </main>
      </div>
    </div>
  );
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button onClick={onClick} disabled={disabled} title={label} aria-label={label} className="rounded-full p-2 text-ink-2 transition hover:bg-sand disabled:opacity-30">
      {children}
    </button>
  );
}

function SaveStatus({ state, unpublished, publishedAt }: { state: "saved" | "saving" | "dirty" | "error"; unpublished: boolean; publishedAt: string | null }) {
  const text =
    state === "saving" || state === "dirty"
      ? "Saving draft"
      : state === "error"
        ? "Not saved, check your connection"
        : unpublished
          ? "Draft saved, not published yet"
          : publishedAt
            ? `Live since ${new Date(publishedAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}`
            : "Live";
  return (
    <p className={cn("flex items-center gap-1 text-[11px]", state === "error" ? "text-bad" : "text-muted")}>
      {state === "saving" || state === "dirty" ? <Loader2 className="size-3 animate-spin" /> : state === "error" ? <CloudOff className="size-3" /> : <span className={cn("size-1.5 rounded-full", unpublished ? "bg-warn" : "bg-ok")} />}
      {text}
    </p>
  );
}

function MoreMenu({ onDiscard, canDiscard, url, onHistory }: { onDiscard: () => void; canDiscard: boolean; url: string; onHistory: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <IconBtn label="More" onClick={() => setOpen((o) => !o)}><MoreHorizontal className="size-4" /></IconBtn>
      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
            <motion.div initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.97 }} className="absolute right-0 z-40 mt-2 w-56 origin-top-right rounded-2xl border border-line bg-white p-1.5 shadow-xl">
              <a href={url} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-sand"><ExternalLink className="size-4" /> View live store</a>
              <button onClick={() => { setOpen(false); onHistory(); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-sand"><History className="size-4" /> Version history</button>
              <Link href="/dashboard/media" target="_blank" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-sand"><Sparkles className="size-4" /> Media library</Link>
              <button disabled={!canDiscard} onClick={() => { setOpen(false); onDiscard(); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-bad hover:bg-red-50 disabled:opacity-40"><Trash2 className="size-4" /> Discard unpublished changes</button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/** A small celebratory burst when the store is published. */
function Burst({ k }: { k: number }) {
  const colors = ["#E8590C", "#F5B400", "#1F3B2D", "#2F9E44", "#FF4F79"];
  return (
    <AnimatePresence>
      {k > 0 && (
        <motion.div key={k} className="pointer-events-none absolute inset-0" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: 0.7, duration: 0.3 }} aria-hidden>
          {Array.from({ length: 16 }, (_, i) => {
            const a = (i / 16) * Math.PI * 2;
            return (
              <motion.span
                key={i}
                className="absolute top-1/2 left-1/2 size-1.5 rounded-full"
                style={{ background: colors[i % colors.length] }}
                initial={{ x: 0, y: 0, scale: 1 }}
                animate={{ x: Math.cos(a) * (44 + (i % 3) * 14), y: Math.sin(a) * (30 + (i % 3) * 10), scale: 0.4 }}
                transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              />
            );
          })}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

type Update = (fn: (t: Theme) => Theme, key?: string) => void;

function PaidNote({ what }: { what: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-2xl bg-brand-soft p-3.5 text-sm text-brand-dark">
      <Lock className="mt-0.5 size-4 shrink-0" />
      <p>
        {what} is part of the Growth plan. You can set it up here, but buyers will only see it after you{" "}
        <Link href="/dashboard/settings/billing" className="font-semibold underline">upgrade</Link>.
      </p>
    </div>
  );
}

/* ───────────────────────── sections ───────────────────────── */

function SectionsPanel({ theme, update, select, premium }: { theme: Theme; update: Update; select: (id: string | null) => void; premium: boolean }) {
  const [adding, setAdding] = useState(false);
  const add = (type: SectionType) => {
    const s = newSection(type, uid(type));
    update((t) => ({ ...t, sections: [...t.sections, s] }));
    setAdding(false);
    setTimeout(() => select(s.id), 50);
  };
  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-sm font-semibold">Homepage sections</h2>
        <span className="text-xs text-muted">Drag to reorder</span>
      </div>
      <DragDropProvider
        onDragEnd={(e) => {
          if (e.canceled) return;
          const { source } = e.operation;
          if (source && isSortable(source) && source.initialIndex !== source.index) {
            const from = source.initialIndex;
            const to = source.index;
            update((t) => {
              const list = [...t.sections];
              const [m] = list.splice(from, 1);
              list.splice(to, 0, m);
              return { ...t, sections: list };
            });
          }
        }}
      >
        <ul className="space-y-1.5">
          {theme.sections.map((s, i) => (
            <SortableRow key={s.id} s={s} index={i} update={update} select={select} />
          ))}
        </ul>
      </DragDropProvider>
      {theme.sections.length === 0 && <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">Your homepage is empty. Add a section to get started.</p>}

      <AnimatePresence initial={false} mode="wait">
        {adding ? (
          <motion.div key="picker" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mt-4 rounded-2xl border border-line bg-white p-3">
              <div className="mb-2 flex items-center justify-between px-1">
                <h3 className="text-sm font-semibold">Add a section</h3>
                <button onClick={() => setAdding(false)} className="rounded-full p-1 hover:bg-sand" aria-label="Close"><X className="size-4" /></button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {SECTION_ORDER.map((type, i) => {
                  const m = SECTION_META[type];
                  const taken = m.single && theme.sections.some((s) => s.type === type);
                  return (
                    <motion.button
                      key={type}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.02 }}
                      disabled={taken || theme.sections.length >= 30}
                      onClick={() => add(type)}
                      className="group flex flex-col items-start gap-1.5 rounded-xl border border-line p-3 text-left transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md disabled:pointer-events-none disabled:opacity-40"
                      title={m.description}
                    >
                      <span className="flex w-full items-center justify-between">
                        <span className="grid size-8 place-items-center rounded-lg bg-sand text-ink-2 transition group-hover:bg-brand-soft group-hover:text-brand-dark"><m.icon className="size-4" /></span>
                        {m.paid && !premium && <Lock className="size-3.5 text-muted" />}
                      </span>
                      <span className="text-[13px] font-semibold leading-tight">{m.label}</span>
                      <span className="line-clamp-2 text-[11px] leading-snug text-muted">{m.description}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.button key="add" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setAdding(true)} className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line text-sm font-semibold text-ink-2 transition hover:border-brand hover:text-brand-dark">
            <Plus className="size-4" /> Add section
          </motion.button>
        )}
      </AnimatePresence>
      <p className="mt-6 text-xs leading-relaxed text-muted">Tip: click any part of the preview to jump straight to its settings.</p>
    </div>
  );
}

function SortableRow({ s, index, update, select }: { s: Section; index: number; update: Update; select: (id: string) => void }) {
  const { ref, handleRef, isDragging } = useSortable({ id: s.id, index });
  const m = SECTION_META[s.type];
  return (
    <li ref={ref} className={cn("group flex items-center gap-1 rounded-xl border bg-white pr-1 transition-shadow", isDragging ? "z-10 border-brand shadow-xl" : "border-line hover:border-ink/25")}>
      <button ref={handleRef} className="cursor-grab touch-none self-stretch px-1.5 text-muted hover:text-ink active:cursor-grabbing" aria-label={`Drag to move ${sectionTitle(s)}`}>
        <GripVertical className="size-4" />
      </button>
      <button onClick={() => select(s.id)} className="flex min-w-0 flex-1 items-center gap-2.5 py-2.5 text-left">
        <m.icon className={cn("size-4 shrink-0", s.hidden ? "text-muted/60" : "text-ink-2")} />
        <span className="min-w-0">
          <span className={cn("block truncate text-[13px] font-semibold", s.hidden && "text-muted line-through")}>{sectionTitle(s)}</span>
          <span className="block text-[11px] text-muted">
            {m.label}
            {!s.showOn.mobile ? ", desktop only" : !s.showOn.desktop ? ", mobile only" : ""}
          </span>
        </span>
      </button>
      <button onClick={() => update((t) => ({ ...t, sections: t.sections.map((x) => (x.id === s.id ? { ...x, hidden: !x.hidden } : x)) }))} className="rounded-lg p-1.5 text-muted opacity-60 transition hover:bg-sand hover:text-ink group-hover:opacity-100" aria-label={s.hidden ? "Show section" : "Hide section"}>
        {s.hidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
      <button
        onClick={() =>
          update((t) => {
            const i = t.sections.findIndex((x) => x.id === s.id);
            const copy = { ...structuredClone(s), id: uid(s.type) };
            const list = [...t.sections];
            list.splice(i + 1, 0, copy);
            return { ...t, sections: list };
          })
        }
        disabled={m.single}
        className="rounded-lg p-1.5 text-muted opacity-60 transition hover:bg-sand hover:text-ink group-hover:opacity-100 disabled:hidden"
        aria-label="Duplicate section"
      >
        <Copy className="size-4" />
      </button>
      <button onClick={() => update((t) => ({ ...t, sections: t.sections.filter((x) => x.id !== s.id) }))} className="rounded-lg p-1.5 text-muted opacity-60 transition hover:bg-red-50 hover:text-bad group-hover:opacity-100" aria-label="Delete section">
        <Trash2 className="size-4" />
      </button>
    </li>
  );
}

function SectionSettings({ section: s, update, back, ctx, premium }: { section: Section; update: Update; back: () => void; ctx: Ctx; premium: boolean }) {
  const m = SECTION_META[s.type];
  const set = (key: string, value: unknown) => update((t) => ({ ...t, sections: t.sections.map((x) => (x.id === s.id ? ({ ...x, [key]: value } as Section) : x)) }), `${s.id}.${key}`);
  return (
    <div>
      <button onClick={back} className="-ml-1 mb-3 flex items-center gap-1 rounded-full px-1.5 py-1 text-sm font-medium text-muted hover:bg-sand hover:text-ink">
        <ChevronLeft className="size-4" /> All sections
      </button>
      <div className="mb-5 flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand-dark"><m.icon className="size-5" /></span>
        <div>
          <h2 className="font-semibold leading-tight">{m.label}</h2>
          <p className="text-xs text-muted">{m.description}</p>
        </div>
      </div>
      {m.paid && !premium && <div className="mb-4"><PaidNote what="The countdown" /></div>}
      {s.type === "slideshow" && (
        <p className="mb-4 rounded-xl bg-sand p-3 text-xs text-ink-2">
          Slides come from your banners. <Link href="/dashboard/storefront#banners" className="font-semibold underline">Manage banners</Link>
        </p>
      )}
      <div className="space-y-4">
        {m.fields.map((f) => (
          <FieldControl key={f.key} field={f} obj={s as unknown as Record<string, unknown>} set={set} ctx={ctx} />
        ))}
      </div>
      <div className="mt-6 space-y-3 border-t border-line pt-5">
        <div>
          <Label>Space above</Label>
          <Segmented label="Space above" value={s.spacing} options={[["none", "None"], ["sm", "S"], ["md", "M"], ["lg", "L"]]} onChange={(v) => set("spacing", v)} />
        </div>
        <Toggle label="Show on desktop" checked={s.showOn.desktop} onChange={(v) => set("showOn", { ...s.showOn, desktop: v })} />
        <Toggle label="Show on mobile" checked={s.showOn.mobile} onChange={(v) => set("showOn", { ...s.showOn, mobile: v })} />
        <Toggle label="Hide this section" hint="Keeps its settings but removes it from your store." checked={s.hidden} onChange={(v) => set("hidden", v)} />
      </div>
    </div>
  );
}

/* ───────────────────────── design ───────────────────────── */

const PALETTES: { name: string; c: Theme["colors"] }[] = [
  { name: "Terracotta", c: { primary: "#C2470A", accent: "#1F3B2D", background: "#FFFFFF", surface: "#F6F3EE", text: "#1A1A1A" } },
  { name: "Indigo dye", c: { primary: "#2B3A8C", accent: "#0F1A3D", background: "#FBFAF6", surface: "#E9ECF7", text: "#141827" } },
  { name: "Rani pink", c: { primary: "#C2185B", accent: "#3A0B24", background: "#FFF8FA", surface: "#FCE4EC", text: "#26121B" } },
  { name: "Neem", c: { primary: "#2F7D32", accent: "#143D1C", background: "#FCFDF8", surface: "#E8F3E2", text: "#132015" } },
  { name: "Haldi", c: { primary: "#C77700", accent: "#3D2600", background: "#FFFBF2", surface: "#FFF0CC", text: "#261A08" } },
  { name: "Charcoal", c: { primary: "#111111", accent: "#2B2B2B", background: "#FFFFFF", surface: "#F2F2F2", text: "#111111" } },
];

function Group({ title, children, hint }: { title: string; children: React.ReactNode; hint?: string }) {
  return (
    <section className="mb-7">
      <h3 className="text-sm font-semibold">{title}</h3>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

function DesignPanel({ theme, update }: { theme: Theme; update: Update }) {
  const setColor = (k: keyof Theme["colors"]) => (v: string) => update((t) => ({ ...t, colors: { ...t.colors, [k]: v } }), `color.${k}`);
  return (
    <div>
      <Group title="Colours" hint="Used for buttons, banners, the footer and highlights across your store.">
        <div className="flex flex-wrap gap-2">
          {PALETTES.map((p) => (
            <button key={p.name} onClick={() => update((t) => ({ ...t, colors: p.c }))} title={p.name} className="group flex items-center gap-1 rounded-full border border-line bg-white py-1 pr-2.5 pl-1 text-xs font-medium transition hover:border-ink/40">
              <span className="flex -space-x-1.5">
                {[p.c.primary, p.c.accent, p.c.surface].map((c) => <span key={c} className="size-4 rounded-full ring-2 ring-white" style={{ background: c }} />)}
              </span>
              {p.name}
            </button>
          ))}
        </div>
        <ColorField label="Primary (buttons)" value={theme.colors.primary} onChange={setColor("primary")} />
        <ColorField label="Accent (footer, bars)" value={theme.colors.accent} onChange={setColor("accent")} />
        <ColorField label="Background" value={theme.colors.background} onChange={setColor("background")} />
        <ColorField label="Surface (cards)" value={theme.colors.surface} onChange={setColor("surface")} />
        <ColorField label="Text" value={theme.colors.text} onChange={setColor("text")} />
      </Group>

      <Group title="Fonts">
        <div>
          <Label>Headings</Label>
          <div className="grid grid-cols-2 gap-2">
            {HEADING_FONTS.map((f) => (
              <button
                key={f.key}
                onClick={() => update((t) => ({ ...t, fonts: { ...t.fonts, heading: f.key } }))}
                className={cn("rounded-xl border bg-white px-3 py-2.5 text-left transition", theme.fonts.heading === f.key ? "border-brand ring-2 ring-brand/20" : "border-line hover:border-ink/30")}
              >
                <span className="block truncate text-lg leading-tight" style={{ fontFamily: `"${f.family}", ${f.fallback}` }}>{f.family.split(" ")[0]}</span>
                <span className="block truncate text-[11px] text-muted">{f.label.replace(/^[^(]+\(|\)$/g, "")}</span>
              </button>
            ))}
          </div>
        </div>
        <label className="block">
          <Label>Body text</Label>
          <select className={inputCls} value={theme.fonts.body} onChange={(e) => update((t) => ({ ...t, fonts: { ...t.fonts, body: e.target.value } }))}>
            {BODY_FONTS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
          </select>
        </label>
      </Group>

      <Group title="Shape">
        <div>
          <Label>Corner rounding</Label>
          <Segmented label="Corner rounding" value={theme.shape.radius} options={[["none", "Sharp"], ["sm", "Subtle"], ["md", "Soft"], ["lg", "Round"]]} onChange={(v) => update((t) => ({ ...t, shape: { ...t.shape, radius: v as Theme["shape"]["radius"] } }))} />
        </div>
        <div>
          <Label>Buttons</Label>
          <Segmented label="Buttons" value={theme.shape.buttons} options={[["pill", "Pill"], ["solid", "Solid"], ["outline", "Outline"]]} onChange={(v) => update((t) => ({ ...t, shape: { ...t.shape, buttons: v as Theme["shape"]["buttons"] } }))} />
        </div>
      </Group>

      <Group title="Browser tab icon">
        <ImageField label="Favicon" hint="A square image, at least 64 by 64 pixels. Leave empty to use your logo." value={theme.favicon} onChange={(u) => update((t) => ({ ...t, favicon: u }))} />
      </Group>

      <Group title="Page background">
        <Segmented label="Page background" value={theme.background.style} options={[["plain", "Plain"], ["dots", "Dots"], ["grain", "Grain"], ["image", "Image"]]} onChange={(v) => update((t) => ({ ...t, background: { ...t.background, style: v as Theme["background"]["style"] } }))} />
        {theme.background.style === "image" && <ImageField label="Background image" hint="A soft, low-contrast texture works best behind products." value={theme.background.image} onChange={(u) => update((t) => ({ ...t, background: { ...t.background, image: u } }))} />}
      </Group>
    </div>
  );
}

/* ───────────────────────── templates ───────────────────────── */

function TemplatesPanel({ current, apply }: { current: string; apply: (key: string) => void }) {
  return (
    <div>
      <h2 className="text-sm font-semibold">Start from a template</h2>
      <p className="mt-0.5 mb-4 text-xs text-muted">Changes colours, fonts and homepage layout. Your products, menu and custom CSS stay as they are.</p>
      <div className="space-y-3">
        {TEMPLATES.map((tpl, i) => {
          const t = templateTheme(tpl.key);
          const hf = headingFont(t.fonts.heading);
          const on = current === tpl.key;
          return (
            <motion.button
              key={tpl.key}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              whileHover={{ y: -3 }}
              onClick={() => apply(tpl.key)}
              className={cn("group block w-full overflow-hidden rounded-2xl border bg-white text-left transition-shadow hover:shadow-lg", on ? "border-brand ring-2 ring-brand/25" : "border-line")}
            >
              <div className="relative h-32 overflow-hidden p-3" style={{ background: t.colors.background }}>
                <div className="flex h-full gap-2">
                  <div className="relative flex flex-[1.4] flex-col justify-end overflow-hidden p-3" style={{ background: t.colors.accent, borderRadius: t.shape.radius === "none" ? 0 : t.shape.radius === "lg" ? 16 : 8 }}>
                    <div className="absolute -top-6 -left-6 size-24 rounded-full opacity-70 blur-2xl transition-transform duration-700 group-hover:translate-x-6" style={{ background: t.colors.primary }} />
                    <span className="relative text-lg leading-none text-white" style={{ fontFamily: `"${hf.family}", ${hf.fallback}` }}>{tpl.name}</span>
                    <span className="relative mt-2 h-4 w-14" style={{ background: t.colors.primary, borderRadius: t.shape.buttons === "pill" ? 99 : 4 }} />
                  </div>
                  <div className="flex flex-1 flex-col gap-2">
                    {[0, 1].map((k) => <div key={k} className="flex-1" style={{ background: t.colors.surface, borderRadius: t.shape.radius === "none" ? 0 : 8 }} />)}
                  </div>
                </div>
                {on && <span className="absolute top-2 right-2 flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 text-[11px] font-semibold text-white"><Check className="size-3" /> Current</span>}
              </div>
              <div className="px-4 py-3">
                <p className="text-sm font-semibold">{tpl.name}</p>
                <p className="text-xs text-muted">{tpl.blurb}</p>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

/* ───────────────────────── header, pages, pop-up ───────────────────────── */

function Accordion({ title, children, defaultOpen, onToggle }: { title: string; children: React.ReactNode; defaultOpen?: boolean; onToggle?: (open: boolean) => void }) {
  const [open, setOpen] = useState(Boolean(defaultOpen));
  return (
    <div className="border-b border-line">
      <button
        onClick={() => {
          setOpen(!open);
          onToggle?.(!open);
        }}
        className="flex w-full items-center justify-between py-3.5 text-sm font-semibold"
        aria-expanded={open}
      >
        {title}
        <motion.span animate={{ rotate: open ? 45 : 0 }}><Plus className="size-4 text-muted" /></motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="space-y-4 pb-5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Fields<K extends keyof Theme>({ part, fields, theme, update, ctx }: { part: K; fields: Field[]; theme: Theme; update: Update; ctx: Ctx }) {
  const obj = theme[part] as unknown as Record<string, unknown>;
  return (
    <>
      {fields.map((f) => (
        <FieldControl key={f.key} field={f} obj={obj} ctx={ctx} set={(k, v) => update((t) => ({ ...t, [part]: { ...(t[part] as object), [k]: v } }), `${String(part)}.${k}`)} />
      ))}
    </>
  );
}

function LayoutPanel({ theme, update, ctx, premium, onPopupFocus, setView }: { theme: Theme; update: Update; ctx: Ctx; premium: boolean; onPopupFocus: (v: boolean) => void; setView: (v: "home" | "product") => void }) {
  return (
    <div className="-mt-1">
      <Accordion title="Announcement bar" defaultOpen>
        <Fields part="announcement" theme={theme} update={update} ctx={ctx} fields={[
          { kind: "toggle", key: "enabled", label: "Show announcement bar" },
          { kind: "text", key: "text", label: "Message", max: 140, placeholder: "Free shipping above ₹999" },
          { kind: "link", key: "link", label: "Link (optional)" },
          { kind: "toggle", key: "scroll", label: "Scroll the text", hint: "Good for longer messages on mobile." },
        ]} />
      </Accordion>
      <Accordion title="Header and menu">
        <Fields part="header" theme={theme} update={update} ctx={ctx} fields={[
          { kind: "segmented", key: "layout", label: "Logo position", options: [["left", "Left"], ["center", "Centered"]] },
          { kind: "toggle", key: "sticky", label: "Stay visible while scrolling" },
          { kind: "toggle", key: "showSearch", label: "Show search" },
          { kind: "list", key: "menu", label: "Menu links", itemLabel: "link", max: 8, blank: { label: "", link: "" }, fields: [
            { kind: "text", key: "label", label: "Label", max: 30 },
            { kind: "link", key: "link", label: "Link" },
          ] },
        ]} />
      </Accordion>
      <Accordion title="Footer">
        <Fields part="footer" theme={theme} update={update} ctx={ctx} fields={[
          { kind: "toggle", key: "showAbout", label: "Show your About text" },
          { kind: "toggle", key: "showPolicies", label: "Show policy links" },
          { kind: "text", key: "note", label: "Small print", max: 200, placeholder: "GSTIN 29ABCDE1234F1Z5" },
        ]} />
      </Accordion>
      <Accordion title="Product cards">
        <Fields part="listing" theme={theme} update={update} ctx={ctx} fields={[
          { kind: "segmented", key: "cardStyle", label: "Card style", options: [["clean", "Clean"], ["framed", "Framed"], ["overlay", "Overlay"]] },
          { kind: "segmented", key: "ratio", label: "Photo shape", options: [["square", "Square"], ["portrait", "Portrait"], ["landscape", "Wide"]] },
          { kind: "range", key: "columnsDesktop", label: "Columns on desktop", min: 2, max: 5 },
          { kind: "range", key: "columnsMobile", label: "Columns on mobile", min: 1, max: 2 },
          { kind: "toggle", key: "quickAdd", label: "Quick add button", hint: "Adds to cart without opening the product." },
          { kind: "toggle", key: "hoverSwap", label: "Show second photo on hover" },
        ]} />
      </Accordion>
      <Accordion title="Product page" onToggle={(o) => setView(o ? "product" : "home")}>
        <Fields part="product" theme={theme} update={update} ctx={ctx} fields={[
          { kind: "segmented", key: "gallery", label: "Photo layout", options: [["thumbs", "Thumbnails"], ["grid", "Grid"], ["stack", "Stacked"]] },
          { kind: "toggle", key: "zoom", label: "Zoom on hover" },
          { kind: "toggle", key: "stickyBar", label: "Sticky add-to-cart bar", hint: "Appears when buyers scroll past the button." },
          { kind: "toggle", key: "showRelated", label: "Show related products" },
        ]} />
      </Accordion>
      <Accordion title="Promotional pop-up" onToggle={onPopupFocus}>
        {!premium && <PaidNote what="The pop-up" />}
        <Fields part="popup" theme={theme} update={update} ctx={ctx} fields={[
          { kind: "toggle", key: "enabled", label: "Show pop-up to visitors" },
          { kind: "text", key: "heading", label: "Heading", max: 80 },
          { kind: "textarea", key: "body", label: "Text", rows: 2, max: 240 },
          { kind: "text", key: "couponCode", label: "Coupon code", max: 20, placeholder: "WELCOME10" },
          { kind: "text", key: "ctaLabel", label: "Button text", max: 30 },
          { kind: "image", key: "image", label: "Image" },
          { kind: "range", key: "delay", label: "Show after", min: 0, max: 60, suffix: "s" },
          { kind: "segmented", key: "frequency", label: "Show", options: [["once", "Once"], ["session", "Each visit"], ["always", "Every page"]] },
        ]} />
        <p className="text-xs text-muted">The preview shows the pop-up while this panel is open.</p>
      </Accordion>
    </div>
  );
}

function CodePanel({ theme, update, premium }: { theme: Theme; update: Update; premium: boolean }) {
  return (
    <div>
      <h2 className="text-sm font-semibold">Custom CSS</h2>
      <p className="mt-0.5 mb-3 text-xs text-muted">For fine-tuning beyond the design settings. Applies to your storefront only.</p>
      {!premium && <div className="mb-3"><PaidNote what="Custom CSS" /></div>}
      <textarea
        value={theme.customCss}
        onChange={(e) => update((t) => ({ ...t, customCss: e.target.value }), "customCss")}
        spellCheck={false}
        rows={18}
        maxLength={20000}
        placeholder={".sf .sf-h {\n  letter-spacing: -0.04em;\n}"}
        className="w-full resize-y rounded-2xl border border-line bg-night p-4 font-mono text-[12.5px] leading-relaxed text-mist outline-none placeholder:text-white/30 focus:ring-3 focus:ring-brand/30"
        aria-label="Custom CSS"
      />
      <div className="mt-4 rounded-2xl bg-sand p-4 text-xs leading-relaxed text-ink-2">
        <p className="font-semibold text-ink">Useful hooks</p>
        <p className="mt-1">Variables: <code>--sf-primary</code>, <code>--sf-accent</code>, <code>--sf-bg</code>, <code>--sf-surface</code>, <code>--sf-text</code>, <code>--sf-radius</code>.</p>
        <p className="mt-1">Classes: <code>.sf</code> (whole store), <code>.sf-h</code> (headings), <code>.sf-btn</code> (buttons), <code>[data-section-id]</code> (each section).</p>
        <p className="mt-1">Imports and scripts are removed for safety.</p>
      </div>
    </div>
  );
}

/* ───────────────────────── version history ───────────────────────── */

type VersionRow = { id: string; template: string; sectionCount: number; label: string | null; createdAt: string };

function VersionHistory({ open, onClose, onRestore }: { open: boolean; onClose: () => void; onRestore: (id: string, live: boolean) => Promise<void> }) {
  const [rows, setRows] = useState<VersionRow[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    setRows(null);
    api<{ versions: VersionRow[] }>("/api/storefront/theme/versions").then((r) => setRows(r.versions)).catch(() => setRows([]));
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const name = (key: string) => TEMPLATES.find((t) => t.key === key)?.name ?? key;
  async function run(id: string, live: boolean) {
    if (live && !confirm("Roll your live store back to this version? Buyers will see it straight away.")) return;
    setBusy(id + live);
    await onRestore(id, live);
    setBusy(null);
  }
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <motion.div className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside role="dialog" aria-label="Version history" className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-2xl"
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 380, damping: 38 }}>
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <h2 className="font-display text-xl font-semibold">Version history</h2>
                <p className="text-sm text-muted">Every publish is saved. Your last 30 are kept.</p>
              </div>
              <button onClick={onClose} className="rounded-full p-2 hover:bg-sand" aria-label="Close version history"><X className="size-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              {rows === null ? (
                <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-20 !rounded-2xl" />)}</div>
              ) : rows.length === 0 ? (
                <p className="px-3 py-10 text-center text-sm text-muted">Nothing here yet. Each time you publish, a copy is saved here so you can come back to it.</p>
              ) : (
                <ol className="space-y-2">
                  {rows.map((v, i) => (
                    <li key={v.id} className="rounded-2xl border border-line p-4">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="font-semibold">{when(v.createdAt)}</span>
                        {i === 0 && <span className="rounded-full bg-ok/10 px-2 py-0.5 text-xs font-semibold text-ok">Live now</span>}
                        {i > 0 && v.label && <span className="rounded-full bg-sand px-2 py-0.5 text-xs font-medium text-muted">{v.label}</span>}
                      </div>
                      <p className="mt-0.5 text-sm text-muted">{name(v.template)} template, {v.sectionCount} section{v.sectionCount === 1 ? "" : "s"}</p>
                      <div className="mt-3 flex gap-2">
                        <button disabled={busy !== null} onClick={() => run(v.id, false)} className="rounded-full border border-line px-3 py-1.5 text-sm font-semibold hover:border-ink/40 disabled:opacity-50">
                          {busy === v.id + false ? "Loading…" : "Load into draft"}
                        </button>
                        {i > 0 && (
                          <button disabled={busy !== null} onClick={() => run(v.id, true)} className="rounded-full bg-ink px-3 py-1.5 text-sm font-semibold text-white hover:bg-ink-2 disabled:opacity-50">
                            {busy === v.id + true ? "Rolling back…" : "Roll back live store"}
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
