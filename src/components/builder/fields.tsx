"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ImageIcon, Plus, Trash2, X } from "lucide-react";
import type { Field } from "./meta";
import { MediaPickerModal } from "./media-library";
import { cn } from "@/lib/utils";
import { Img } from "@/components/img";

type Obj = Record<string, unknown>;
export type Ctx = { categories: { id: string; name: string }[] };

export function Label({ children, hint }: { children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <span className="mb-1.5 block">
      <span className="text-[13px] font-semibold text-ink-2">{children}</span>
      {hint && <span className="mt-0.5 block text-xs text-muted">{hint}</span>}
    </span>
  );
}

export const inputCls = "w-full rounded-xl border border-line bg-white px-3 py-2 text-sm outline-none transition focus:border-ink focus:ring-3 focus:ring-ink/8";

export function Segmented({ value, options, onChange, label }: { value: string; options: [string, string][]; onChange: (v: string) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-xl bg-sand p-1">
      {options.map(([v, l]) => {
        const on = v === value;
        return (
          <button key={v} type="button" role="radio" aria-checked={on} onClick={() => onChange(v)} className={cn("relative flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition", on ? "text-ink" : "text-muted hover:text-ink")}>
            {on && <motion.span layoutId={`seg-${label}`} className="absolute inset-0 rounded-lg bg-white shadow-sm" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
            <span className="relative">{l}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4">
      <span>
        <span className="text-[13px] font-semibold text-ink-2">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-muted">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn("relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors", checked ? "bg-night" : "bg-line")}
      >
        <motion.span className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow" animate={{ x: checked ? 20 : 0 }} transition={{ type: "spring", stiffness: 600, damping: 34 }} />
      </button>
    </label>
  );
}

export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    setText(value);
  }
  return (
    <label className="flex items-center gap-3 rounded-xl border border-line bg-white p-1.5 pr-3">
      <span className="relative size-8 shrink-0 overflow-hidden rounded-lg shadow-inner" style={{ background: value }}>
        <input type="color" value={value} onChange={(e) => onChange(e.target.value.toUpperCase())} className="absolute inset-0 size-full cursor-pointer opacity-0" aria-label={`${label} colour`} />
      </span>
      <span className="flex-1 text-[13px] font-semibold text-ink-2">{label}</span>
      <input
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) onChange(e.target.value.toUpperCase());
        }}
        className="w-20 bg-transparent text-right font-mono text-xs uppercase outline-none"
        aria-label={`${label} hex value`}
        maxLength={7}
      />
    </label>
  );
}

export function ImageField({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <Label hint={hint}>{label}</Label>
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => setOpen(true)} className="group relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-sand transition hover:border-ink/40">
          {value ? <Img src={value} alt="" className="size-full object-cover" /> : <ImageIcon className="size-5 text-muted" />}
        </button>
        <div className="flex flex-col items-start gap-1">
          <button type="button" onClick={() => setOpen(true)} className="text-sm font-semibold text-brand-dark hover:underline">
            {value ? "Change image" : "Choose image"}
          </button>
          {value && (
            <button type="button" onClick={() => onChange("")} className="text-xs text-muted hover:text-bad">
              Remove
            </button>
          )}
        </div>
      </div>
      <MediaPickerModal open={open} onClose={() => setOpen(false)} onPick={onChange} selected={value} />
    </div>
  );
}

function toLocal(iso: string) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "";
  const d = new Date(t);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Renders one setting from the field table. */
export function FieldControl({ field: f, obj, set, ctx }: { field: Field; obj: Obj; set: (key: string, value: unknown) => void; ctx: Ctx }) {
  const v = obj[f.key];
  switch (f.kind) {
    case "text":
      return (
        <label className="block">
          <Label>{f.label}</Label>
          <input className={inputCls} value={(v as string) ?? ""} maxLength={f.max} placeholder={f.placeholder} onChange={(e) => set(f.key, e.target.value)} />
        </label>
      );
    case "link":
      return (
        <label className="block">
          <Label hint="A page on your store like /s/your-store?c=sarees, #products, or a full https:// link.">{f.label}</Label>
          <input className={inputCls} value={(v as string) ?? ""} maxLength={300} placeholder="#products" onChange={(e) => set(f.key, e.target.value)} />
        </label>
      );
    case "textarea":
      return (
        <label className="block">
          <Label>{f.label}</Label>
          <textarea className={cn(inputCls, "resize-y leading-relaxed")} rows={f.rows ?? 3} maxLength={f.max} value={(v as string) ?? ""} onChange={(e) => set(f.key, e.target.value)} />
        </label>
      );
    case "image":
      return <ImageField label={f.label} hint={f.hint} value={(v as string) ?? ""} onChange={(u) => set(f.key, u)} />;
    case "select":
      return (
        <label className="block">
          <Label>{f.label}</Label>
          <select className={inputCls} value={(v as string) ?? ""} onChange={(e) => set(f.key, e.target.value)}>
            {f.options.map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </label>
      );
    case "category":
      if (obj.source !== "category") return null;
      return (
        <label className="block">
          <Label>{f.label}</Label>
          <select className={inputCls} value={(v as string) ?? ""} onChange={(e) => set(f.key, e.target.value)}>
            <option value="">Choose a category</option>
            {ctx.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      );
    case "segmented":
      return (
        <div>
          <Label>{f.label}</Label>
          <Segmented label={f.label} value={v as string} options={f.options} onChange={(x) => set(f.key, x)} />
        </div>
      );
    case "toggle":
      return <Toggle label={f.label} hint={f.hint} checked={Boolean(v)} onChange={(x) => set(f.key, x)} />;
    case "range":
      return (
        <label className="block">
          <span className="mb-1.5 flex justify-between text-[13px] font-semibold text-ink-2">
            {f.label}
            <span className="tabular-nums text-muted">
              {v as number}
              {f.suffix}
            </span>
          </span>
          <input type="range" className="w-full accent-[var(--color-brand)]" min={f.min} max={f.max} step={f.step ?? 1} value={v as number} onChange={(e) => set(f.key, Number(e.target.value))} />
        </label>
      );
    case "datetime":
      return (
        <label className="block">
          <Label>{f.label}</Label>
          <input type="datetime-local" className={inputCls} value={toLocal((v as string) ?? "")} onChange={(e) => set(f.key, e.target.value ? new Date(e.target.value).toISOString() : "")} />
        </label>
      );
    case "strings": {
      const list = (v as string[]) ?? [];
      return (
        <div>
          <Label>{f.label}</Label>
          <div className="space-y-2">
            {list.map((s, i) => (
              <div key={i} className="flex gap-2">
                <input className={inputCls} value={s} maxLength={60} onChange={(e) => set(f.key, list.map((x, j) => (j === i ? e.target.value : x)))} aria-label={`${f.itemLabel} ${i + 1}`} />
                <button type="button" onClick={() => set(f.key, list.filter((_, j) => j !== i))} className="rounded-lg px-2 text-muted hover:bg-red-50 hover:text-bad" aria-label={`Remove ${f.itemLabel}`}>
                  <X className="size-4" />
                </button>
              </div>
            ))}
            {list.length < f.max && (
              <button type="button" onClick={() => set(f.key, [...list, ""])} className="flex items-center gap-1 text-sm font-semibold text-brand-dark hover:underline">
                <Plus className="size-4" /> Add {f.itemLabel}
              </button>
            )}
          </div>
        </div>
      );
    }
    case "list":
      return <ListField field={f} value={(v as Obj[]) ?? []} onChange={(x) => set(f.key, x)} ctx={ctx} />;
  }
}

function ListField({ field: f, value, onChange, ctx }: { field: Extract<Field, { kind: "list" }>; value: Obj[]; onChange: (v: Obj[]) => void; ctx: Ctx }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div>
      <Label>{f.label}</Label>
      <div className="space-y-2">
        {value.map((item, i) => {
          const title = (item.name ?? item.q ?? item.quote ?? "") as string;
          const on = open === i;
          return (
            <div key={i} className="overflow-hidden rounded-xl border border-line bg-white">
              <div className="flex items-center">
                <button type="button" onClick={() => setOpen(on ? null : i)} className="flex flex-1 items-center gap-2 px-3 py-2.5 text-left text-sm" aria-expanded={on}>
                  {typeof item.url === "string" && item.url && <Img src={item.url} alt="" className="size-7 rounded-md object-cover" />}
                  <span className="line-clamp-1 flex-1 font-medium">{title || `${f.itemLabel[0].toUpperCase()}${f.itemLabel.slice(1)} ${i + 1}`}</span>
                  <motion.span animate={{ rotate: on ? 180 : 0 }}>
                    <ChevronDown className="size-4 text-muted" />
                  </motion.span>
                </button>
                <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className="px-3 text-muted hover:text-bad" aria-label={`Remove ${f.itemLabel} ${i + 1}`}>
                  <Trash2 className="size-4" />
                </button>
              </div>
              <AnimatePresence initial={false}>
                {on && (
                  <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
                    <div className="space-y-3 border-t border-line p-3">
                      {f.fields.map((sub) => (
                        <FieldControl key={sub.key} field={sub} obj={item} ctx={ctx} set={(k, x) => onChange(value.map((it, j) => (j === i ? { ...it, [k]: x } : it)))} />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
        {value.length < f.max && (
          <button
            type="button"
            onClick={() => {
              onChange([...value, { ...f.blank }]);
              setOpen(value.length);
            }}
            className="flex w-full items-center justify-center gap-1 rounded-xl border border-dashed border-line py-2.5 text-sm font-semibold text-ink-2 transition hover:border-ink/40"
          >
            <Plus className="size-4" /> Add {f.itemLabel}
          </button>
        )}
      </div>
    </div>
  );
}
